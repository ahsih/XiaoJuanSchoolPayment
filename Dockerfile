# syntax=docker/dockerfile:1

FROM node:22-alpine AS client-build
WORKDIR /src/xiaojuanschoolpayment.client

COPY xiaojuanschoolpayment.client/package*.json ./
RUN npm ci

COPY xiaojuanschoolpayment.client ./
# School pages are prerendered with the latest published prices read from the live site
# (scripts/prerender-school-pages.cjs). If the site cannot be reached, that step is skipped
# and those pages are rendered in the browser as before.
ENV SIDA_PRERENDER_API_ORIGIN=https://sidaqihang.com
# Node's default heap is sized from the machine's memory and was too small for the Angular compiler on the
# server: "Worker terminated due to reaching memory limit: JS heap out of memory" (2026-11-27). The limit
# applies to the compiler's worker threads too, and only to this build stage, not to the running site.
ENV NODE_OPTIONS=--max-old-space-size=4096
# `ng build` copies public/ into dist, which stored every photo and video once more. The runtime stage takes
# public/assets straight from this stage instead, so the build's copy is removed in the same step and never
# kept: with 9.25 GB of media the deploy ran out of disk on 2026-12-04 (no space left on device).
RUN npm run build \
 && rm -rf dist/xiaojuanschoolpayment.client/browser/assets

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server-build
WORKDIR /src

COPY XiaoJuanSchoolPayment.Server ./XiaoJuanSchoolPayment.Server

# Wait for the client build before compiling the server. BuildKit runs stages that do not depend on each other
# at the same time, and the production server has only 3.6 GB of memory: the Angular compiler and
# `dotnet publish` together do not fit. Copying one small file from the finished client build makes this stage
# start after it, without storing the photos and videos again.
COPY --from=client-build /src/xiaojuanschoolpayment.client/package.json /tmp/client-build-finished

# The Visual Studio SPA project reference is only needed for local development.
# The container builds Angular separately and serves the compiled files from wwwroot.
RUN sed -i '/<ProjectReference Include=.*xiaojuanschoolpayment.client.esproj/,/<\/ProjectReference>/d' ./XiaoJuanSchoolPayment.Server/XiaoJuanSchoolPayment.Server.csproj
RUN dotnet restore ./XiaoJuanSchoolPayment.Server/XiaoJuanSchoolPayment.Server.csproj
RUN dotnet publish ./XiaoJuanSchoolPayment.Server/XiaoJuanSchoolPayment.Server.csproj \
    --configuration Release \
    --output /app/publish \
    --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://0.0.0.0:8080
ENV ASPNETCORE_ENVIRONMENT=Production

COPY --from=server-build /app/publish ./
# The Angular build goes straight into wwwroot. It holds every photo and video (5.5 GB in November 2026), and
# every COPY stores them once more: passing them through the server build and `dotnet publish` as before kept
# five copies during a build, which filled the server's disk (2026-11-27). The server reads wwwroot from disk
# at run time (UseStaticFiles, SpaSeoHtmlRenderer), so it does not need these files when it is published.
COPY --from=client-build /src/xiaojuanschoolpayment.client/dist/xiaojuanschoolpayment.client/browser ./wwwroot
COPY --from=client-build /src/xiaojuanschoolpayment.client/public/assets ./wwwroot/assets

EXPOSE 8080
ENTRYPOINT ["dotnet", "XiaoJuanSchoolPayment.Server.dll"]
