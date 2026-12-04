using XiaoJuanSchoolPayment.Server.Data;

using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  public static partial class DataInitialize
  {
    private const int UsdCurrencyId = 1;
    private const int CnyCurrencyId = 3;
    private const int PhpCurrencyId = 5;
    private const int KrwCurrencyId = 6;
    private const int JpyCurrencyId = 7;
    private const int NtdCurrencyId = 8;
    private static readonly Guid CiaSchoolId = Guid.Parse("2f6a6d78-b2f1-4b84-9ac4-1d3b3bd10c1a");
    private static readonly Guid EvSchoolId = Guid.Parse("d48cd1f9-d76b-4b52-9960-e9db057f577d");
    private static readonly Guid SmeagCapitalSchoolId = Guid.Parse("a63e5c21-7b2d-4dc7-9f34-2ea19bb78046");
    private static readonly Guid CpiSchoolId = Guid.Parse("8c5d52f6-cfe1-45d9-9b66-1c5c0cdb2a6d");
    private static readonly Guid BCebuSchoolId = Guid.Parse("f7d8a312-4c91-46e9-87a1-2d63c89b0e54");
    private static readonly Guid CpilsSchoolId = Guid.Parse("6d0bcf03-e6d7-41b3-b14f-1467e762747d");
    private static readonly Guid IbreezeSchoolId = Guid.Parse("91d9b221-7f86-4f4a-86c1-a58669b937ab");
    private static readonly Guid CellaUniSchoolId = Guid.Parse("b72fd28e-c886-4fb4-a219-2afb20af57ab");
    private static readonly Guid CellaPremiumSchoolId = Guid.Parse("42e9ef51-27b9-4b48-aaac-00f3ac8ef3d8");
    private static readonly Guid FellaSchoolId = Guid.Parse("ec6d3456-b310-46b8-9f4c-f7173c2a4e7c");
    private static readonly Guid PhilinterSchoolId = Guid.Parse("7a2e4b6c-8d51-42e7-9f3b-0a2d9f4c5b31");
    private static readonly Guid PinesSchoolId = Guid.Parse("3e72d4cb-9f12-4f21-9d7b-6b356a99f019");
    private static readonly Guid BeciSchoolId = Guid.Parse("8fa41c8c-0bb4-4bf3-a0c2-e28f07fd0c62");
    private static readonly Guid JicSchoolId = Guid.Parse("b9eb0a1e-1b2a-4e9f-8f63-0bd6f0c4417a");
    private static readonly Guid MonolSchoolId = Guid.Parse("2d7c4bd9-0f3b-4b2d-9fb7-d53c2d6a90df");
    private static readonly Guid MonolSpartaSchoolId = Guid.Parse("69b2f15b-b47c-4c18-8ee5-a962d848ca82");
    private static readonly Guid WalesSchoolId = Guid.Parse("6b825ff8-4f79-4b65-9447-2f4e7abef0a1");
    private static readonly Guid AnjSchoolId = Guid.Parse("9a6f0a73-b5e4-4d18-9c2d-3f5e7a8b1c04");
    private static readonly Guid ImsSchoolId = Guid.Parse("1c8f47a6-90d2-4b7f-a35e-6a08d7c1f259");
    private static readonly Guid EgSchoolId = Guid.Parse("82cbcbad-1162-4088-823d-ea100bfee689");
    private static readonly Guid WeSchoolId = Guid.Parse("783171c4-90e8-448c-91a4-2caf09e65c03");
    private static readonly Guid HelpSchoolId = Guid.Parse("a4c3183e-b569-4b1f-b854-fcdd019b4d1a");
    private static readonly Guid AelcSchoolId = Guid.Parse("65762fe8-70e4-4491-abfc-c636a0e707f9");
    private static readonly Guid EnderunSchoolId = Guid.Parse("d63f8a4e-27e2-45e9-b1cc-a5223e5d118f");
    private static readonly Guid AmericanEnglishSchoolId = Guid.Parse("4f0709fe-2a93-4dd5-8d0f-2819115f0288");
    private static readonly Guid BerlitzSchoolId = Guid.Parse("f5635f19-41a2-4d23-99ab-9cb2c05af112");
    private static readonly Guid MbcSchoolId = Guid.Parse("51f7d253-0f88-4a2b-bd68-640253ef8cbc");
    private static readonly Guid GlcSchoolId = Guid.Parse("f16a6538-19a2-46c5-a93e-5cd0f19c60f7");
    private static readonly Guid IuSchoolId = Guid.Parse("bc2606e1-7dc1-4f15-8a47-6424ea15936f");
    private static readonly Guid IclSchoolId = Guid.Parse("4f2f0199-4be0-4fb4-9cc2-01d5f7f2342c");
    private static readonly Guid IloiloWeSchoolId = Guid.Parse("c6f1485a-67e3-47da-92cb-f6ec9b8f5127");
    private static readonly Guid IloiloPiaSchoolId = Guid.Parse("a7c35f31-6e94-49c3-9d4a-b7e4a6918f52");
    private static readonly Guid EroomSchoolId = Guid.Parse("e5c0c1d4-0b7a-4d7e-8f3a-2c91b6a54012");
    private static readonly Guid BtesSchoolId = Guid.Parse("4c8fe4d2-9175-4f42-8f0e-2c6a9d7301be");
    private static readonly Guid CebuBlueOceanSchoolId = Guid.Parse("7f0a6bd2-39b4-43f6-a65d-0c821a75e934");
    private static readonly Guid MintSchoolId = Guid.Parse("df340d18-4c50-4e1b-9779-8fbb3be62d70");
    private const string CiaSchoolName = "CIA Cebu International Academy";
    private const string EvSchoolName = "EV Academy";
    private const string SmeagCapitalSchoolName = "SMEAG Capital";
    private const string CpiSchoolName = "菲律宾宿务CPI语言学校";
    private const string LegacyCpiSchoolName = "CPI Cebu Pelis Institute";
    private const string BCebuSchoolName = "菲律宾宿务B'Cebu语言学校";
    private const string LegacyBCebuSchoolName = "BECI B'Cebu";
    private const string CpilsSchoolName = "菲律宾宿务CPILS语言学校";
    private const string LegacyCpilsSchoolName = "CPILS";
    private const string IbreezeSchoolName = "菲律宾宿务I.BREEZE语言学校";
    private const string LegacyIbreezeSchoolName = "I.BREEZE International Language Center";
    private const string CellaUniSchoolName = "菲律宾宿务CELLA Uni Sparta Campus";
    private const string CellaPremiumSchoolName = "菲律宾宿务CELLA Premium Campus";
    private const string FellaSchoolName = "菲律宾宿务English Fella语言学校";
    private const string LegacyFellaSchoolName = "English Fella";
    private const string PhilinterSchoolName = "菲律宾宿务Philinter语言学校";
    private const string LegacyPhilinterSchoolName = "Philinter Academy";
    private const string PinesSchoolName = "菲律宾碧瑶PINES语言学校";
    private const string LegacyPinesSchoolName = "PINES International Academy";
    private const string BeciSchoolName = "菲律宾碧瑶BECI语言学校";
    private const string LegacyBeciSchoolName = "BECI International Language Academy";
    private const string ApiBeciSchoolName = "API BECI";
    private const string JicSchoolName = "菲律宾碧瑶JIC语言学校";
    private const string LegacyJicSchoolName = "Baguio JIC Academy";
    private const string JicAcademyBaguioName = "JIC Academy Baguio";
    private const string MonolSchoolName = "菲律宾碧瑶MONOL主校区";
    private const string LegacyMonolChineseSchoolName = "菲律宾碧瑶MONOL语言学校";
    private const string LegacyMonolSchoolName = "MONOL";
    private const string MonolFullSchoolName = "Models of Nonpareil and Outstanding Learning";
    private const string MonolSpartaSchoolName = "菲律宾碧瑶MONOL斯巴达校区";
    private const string LegacyMonolSpartaSchoolName = "MONOL Sparta Campus";
    private const string WalesSchoolName = "菲律宾碧瑶WALES语言学校";
    private const string LegacyWalesSchoolName = "WALES Academy";
    private const string WalesFullSchoolName = "Widest Asian Learners English School Inc.";
    private const string WalesShortSchoolName = "WALES";
    private const string AnjSchoolName = "菲律宾碧瑶A&J e-Edu English Academy";
    private const string LegacyAnjSchoolName = "A&J e-Edu English Academy";
    private const string ImsSchoolName = "菲律宾宿务IMS Academy";
    private const string EgSchoolName = "菲律宾克拉克EG语言学校";
    private const string LegacyEgSchoolName = "EG Academy";
    private const string EgFullSchoolName = "Education Group Granma INC";
    private const string WeSchoolName = "菲律宾克拉克WE Academy语言学校";
    private const string LegacyWeSchoolName = "Clark WE Academy";
    private const string WeShortSchoolName = "WE Academy";
    private const string HelpSchoolName = "菲律宾克拉克HELP English语言学校";
    private const string LegacyHelpSchoolName = "HELP English Clark";
    private const string HelpClarkSchoolName = "HELP Clark";
    private const string AelcSchoolName = "菲律宾克拉克AELC语言学校";
    private const string LegacyAelcSchoolName = "AELC / Native-focused Clark Schools";
    private const string AelcFullSchoolName = "American English Learning Center";
    private const string EnderunSchoolName = "菲律宾马尼拉Enderun语言学校";
    private const string LegacyEnderunSchoolName = "Enderun Extension";
    private const string AmericanEnglishSchoolName = "菲律宾马尼拉American-English-Skill语言学校";
    private const string LegacyAmericanEnglishSchoolName = "American English Skills Development Center";
    private const string BerlitzSchoolName = "菲律宾马尼拉Berlitz语言学校";
    private const string LegacyBerlitzSchoolName = "Berlitz Philippines";
    private const string MbcSchoolName = "菲律宾马尼拉Business College学校";
    private const string LegacyMbcSchoolName = "Manila Business College";
    private const string GlcSchoolName = "菲律宾宿务Global Language Cebu";
    private const string IuSchoolName = "菲律宾宿务IU English Academy";
    private const string IclSchoolName = "菲律宾宿务ICL English Academy";
    private const string IloiloWeSchoolName = "菲律宾伊洛伊洛WE Academy";
    private const string LegacyIloiloWeSchoolName = "WE Academy Iloilo";
    private const string AlternateIloiloWeSchoolName = "We Academy Iloilo";
    private const string IloiloPiaSchoolName = "菲律宾伊洛伊洛PIA语言学校";
    private const string IloiloPiaFullSchoolName = "Polyglot International Academy";
    private const string IloiloPiaAlternateSchoolName = "PIA Iloilo";
    private const string EroomSchoolName = "菲律宾巴科洛德E-Room Language Center";
    private const string EroomFullSchoolName = "E-Room Language Center";
    private const string EroomAlternateSchoolName = "EROOM";
    private const string BtesSchoolName = "菲律宾宿务BTES English Academy";
    private const string CebuBlueOceanSchoolName = "菲律宾宿务Cebu Blue Ocean Academy";
    private const string MintSchoolName = "菲律宾薄荷岛English MINT International Academy";

    public static async Task SeedAsync(IServiceProvider services)
    {
      using var scope = services.CreateScope();
      var provider = scope.ServiceProvider;
      var context = provider.GetRequiredService<AppDbContext>();

      ConfigureInsertOnlySeeding(context);

      await SeedCurrenciesAsync(context);
      await SeedMintPricingAsync(context);
      await SeedCiaPricingAsync(context);
      await SeedBtesPricingAsync(context);
      await SeedEvPricingAsync(context);
      await SeedLaMerPricingAsync(context);
      await SeedSmeagCapitalPricingAsync(context);
      await SeedCpiPricingAsync(context);
      await SeedBCebuPricingAsync(context);
      await SeedCpilsPricingAsync(context);
      await SeedIbreezePricingAsync(context);
      await SeedCellaPricingAsync(context);
      await SeedFellaPricingAsync(context);
      await SeedPhilinterPricingAsync(context);
      await SeedPinesPricingAsync(context);
      await SeedCebuBlueOceanPricingAsync(context);
      await SeedBeciPricingAsync(context);
      await SeedJicPricingAsync(context);
      await SeedMonolPricingAsync(context);
      await SeedMonolSpartaPricingAsync(context);
      await SeedWalesPricingAsync(context);
      await SeedAnjPricingAsync(context);
      await SeedAnjSingleRoomCommissionPolicyAsync(context);
      await SeedImsPricingAsync(context);
      await SeedEgPricingAsync(context);
      await SeedWePricingAsync(context);
      await SeedHelpPricingAsync(context);
      await SeedAelcPricingAsync(context);
      await SeedEnderunPricingAsync(context);
      await SeedAmericanEnglishPricingAsync(context);
      await SeedBerlitzPricingAsync(context);
      await SeedMbcPricingAsync(context);
      await SeedGlcPricingAsync(context);
      await SeedIuPricingAsync(context);
      await SeedIclPricingAsync(context);
      await SeedIloiloWePricingAsync(context);
      await SeedIloiloPiaPricingAsync(context);
      await SeedEroomPricingAsync(context);
      await SeedRegionalStartingPricesAsync(context);
    }

    private static void ConfigureInsertOnlySeeding(AppDbContext context)
    {
      // Startup seeding may add missing baseline records, but live database values
      // and records must remain owned by production after their initial creation.
      context.ChangeTracker.StateChanged += (_, args) =>
      {
        if (args.NewState == Microsoft.EntityFrameworkCore.EntityState.Modified)
        {
          args.Entry.CurrentValues.SetValues(args.Entry.OriginalValues);
          args.Entry.State = Microsoft.EntityFrameworkCore.EntityState.Unchanged;
        }
        else if (args.NewState == Microsoft.EntityFrameworkCore.EntityState.Deleted)
        {
          args.Entry.State = Microsoft.EntityFrameworkCore.EntityState.Unchanged;
        }
      };
    }

    private static async Task SeedMintPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == MintSchoolId || x.Name == MintSchoolName ||
        x.Name == "English MINT International Academy" || x.Name == "English MINT");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = MintSchoolId,
          Name = MintSchoolName,
          CreatedDate = now,
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = MintSchoolName;
      }

      var schoolId = school.Id;
      const string priceNote = "English MINT学校资料明确列出的固定周数美元价格；20周按用户确认的4周平均价乘5计算；常规报价开放4/8/12/16/20/24周。";
      var weeks = new[] { 1, 2, 3, 4, 8, 12, 16, 20, 24 };

      static void AddLessons(AppDbContext db, Guid id, DateTime updated, int[] durations, string name, decimal[] prices, string schedule, string note)
      {
        for (var index = 0; index < durations.Length; index++)
        {
          UpsertLesson(db, id, name, durations[index], prices[index], schedule, updated, note);
        }
      }

      AddLessons(context, schoolId, now, weeks, "Adult ESL｜成人综合英语", new[] { 420m, 625m, 800m, 950m, 1900m, 2850m, 3800m, 4750m, 5700m }, "每天4节一对一 + 2节1:2 Speak-Up Duo + 2节1:8 Debate/Roundtable", priceNote);
      AddLessons(context, schoolId, now, weeks, "Junior ESL｜青少年英语", new[] { 550m, 825m, 1055m, 1250m, 2500m, 3750m, 5000m, 6250m, 7500m }, "每天4节一对一 + 4节团体课；按年龄和英语水平分班", priceNote);
      AddLessons(context, schoolId, now, weeks, "Speaking Master｜口语强化", new[] { 400m, 600m, 760m, 900m, 1800m, 2700m, 3600m, 4500m, 5400m }, "每天4节一对一 + 2节1:2 Speak-Up Duo", priceNote);
      AddLessons(context, schoolId, now, weeks, "Lite ESL｜轻量综合英语", new[] { 370m, 560m, 720m, 850m, 1700m, 2550m, 3400m, 4250m, 5100m }, "每天4节一对一；可参加开放的视听课和图书馆自习", priceNote);

      static void AddRooms(AppDbContext db, Guid id, DateTime updated, int[] durations, string name, decimal[] prices, string description)
      {
        for (var index = 0; index < durations.Length; index++)
        {
          UpsertRoom(db, id, name, durations[index], prices[index], description, updated);
        }
      }

      AddRooms(context, schoolId, now, weeks, "高级单人间（Premium Single）", new[] { 540m, 810m, 1080m, 1350m, 2700m, 4050m, 5400m, 6750m, 8100m }, "每人美元价格；房型与空房须由学校确认");
      AddRooms(context, schoolId, now, weeks, "高级双人间（Premium Twin）", new[] { 400m, 600m, 800m, 1000m, 2000m, 3000m, 4000m, 5000m, 6000m }, "每人美元价格；2026下半年淡季现金优惠适用于双人间");
      AddRooms(context, schoolId, now, weeks, "标准单人间（Deluxe Single）", new[] { 480m, 720m, 960m, 1200m, 2400m, 3600m, 4800m, 6000m, 7200m }, "每人美元价格；房型与空房须由学校确认");
      AddRooms(context, schoolId, now, weeks, "标准双人间（Deluxe Twin）", new[] { 380m, 570m, 760m, 950m, 1900m, 2850m, 3800m, 4750m, 5700m }, "每人美元价格；2周成人与亲子全包方案使用此房型");

      UpsertLesson(context, schoolId, "成人2周全包方案", 2, 1050m, "成人每天4节一对一 + 2节1:2 + 2节1:8；Deluxe双人间", now, "每人1,050美元，另收100美元注册费；含课程、Deluxe Twin、餐食、当地费用和TAG机场接机。");
      UpsertLesson(context, schoolId, "亲子2周全包方案", 2, 1850m, "1位家长每天4节一对一；1位10岁以上孩子每天4节一对一 + 4节团体课；共用Deluxe双人间", now, "每家庭1,850美元，另收注册费100美元/人；含课程、住宿、餐食、当地费用和TAG机场接机。");

      // School family guide 2026-11-25: 2/3/4/6/8/10/12 weeks; 2 parents + 1 child (Triple) has only 2–4 weeks, 6–12 weeks are 待学校确认.
      var familyWeeks = new[] { 2, 3, 4, 6, 8, 10, 12 };
      const string familySchedule = "家长每天4节一对一（上午Session A或下午Session B）；6至14周岁孩子每天4节一对一＋2节Speak-Up Duo＋2节Debate & Roundtable，另有2节选修课";
      const string familyNote = "项目期2026/12/01–2027/02/28；每个家庭的套餐总价，含500美元家庭定金及学校家庭项目指南列明项目。";
      AddLessons(context, schoolId, now, familyWeeks, "家庭项目｜1位家长＋1位孩子", new[] { 3000m, 4000m, 5000m, 7500m, 10000m, 12500m, 15000m }, familySchedule + "；1间Deluxe Twin", familyNote);
      AddLessons(context, schoolId, now, familyWeeks, "家庭项目｜1位家长＋2位孩子", new[] { 3900m, 5200m, 6500m, 9750m, 13000m, 16250m, 19500m }, familySchedule + "；1间Deluxe Twin，空间可能较紧凑", familyNote);
      AddLessons(context, schoolId, now, new[] { 2, 3, 4 }, "家庭项目｜2位家长＋1位孩子", new[] { 3720m, 4960m, 6200m }, familySchedule + "；1间Triple三人房", familyNote + "6至12周价格待学校确认。");
      AddLessons(context, schoolId, now, familyWeeks, "家庭项目｜2位家长＋2位孩子", new[] { 6000m, 8000m, 10000m, 15000m, 20000m, 25000m, 30000m }, familySchedule + "；2间Deluxe Twin", familyNote);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "常规课程一次性100美元/人；2周全包方案按人数另计", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "学校当地费表各完整周数均列3,000比索；官方当地费合计包含此项，符合条件时可退", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "学校当地费表各完整周数均列7,800比索", now);
      UpsertFee(context, schoolId, "SSP E-Card", 4500m, PhpCurrencyId, "学校当地费表各完整周数均列4,500比索", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4000m, PhpCurrencyId, "12周及以上按学校当地费表计入4,000比索", now);
      UpsertFee(context, schoolId, "邦劳国际机场接机", 500m, PhpCurrencyId, "每人500比索；符合2026下半年淡季活动时免收", now);
      UpsertFee(context, schoolId, "综合管理费", 1000m, PhpCurrencyId, "每周1,000比索", now);
      UpsertFee(context, schoolId, "水费", 250m, PhpCurrencyId, "每周250比索", now);
      UpsertFee(context, schoolId, "基础电费", 500m, PhpCurrencyId, "每周500比索，含20千瓦时；超出按20比索/千瓦时结算", now);
      UpsertFee(context, schoolId, "签证延期累计｜8周", 5140m, PhpCurrencyId, "学校当地费表8周累计金额", now);
      UpsertFee(context, schoolId, "签证延期累计｜12周", 11550m, PhpCurrencyId, "学校当地费表12周累计金额", now);
      UpsertFee(context, schoolId, "签证延期累计｜16周", 15990m, PhpCurrencyId, "学校当地费表16周累计金额", now);
      UpsertFee(context, schoolId, "签证延期累计｜20周", 21030m, PhpCurrencyId, "学校当地费表20周累计金额；课程住宿无20周明确价格，因此不生成完整20周报价", now);
      UpsertFee(context, schoolId, "签证延期累计｜24周", 25470m, PhpCurrencyId, "学校当地费表24周累计金额", now);
      UpsertFee(context, schoolId, "额外住宿一晚", 1000m, PhpCurrencyId, "仅在学校有空房时安排；周六12:00前退房", now);
      UpsertFee(context, schoolId, "离校机场送机", 500m, PhpCurrencyId, "薄荷岛邦劳国际机场每人500比索", now);
      UpsertFee(context, schoolId, "离校码头送站", 1200m, PhpCurrencyId, "塔比拉兰码头每人1,200比索", now);
      UpsertFee(context, schoolId, "洗衣", 150m, PhpCurrencyId, "每5公斤150比索，超出每公斤10比索；通常1至3天", now);
      UpsertFee(context, schoolId, "家庭项目预约金", 500m, UsdCurrencyId, "每个家庭500美元，与周数、人数和房间数无关；已包含在家庭套餐总价中并从余额抵扣", now);
      UpsertFee(context, schoolId, "家庭项目家长不参加课程减免｜2至3周", 150m, UsdCurrencyId, "每位不参加课程的家长减150美元；须报名时确定，不能恢复、增加或转让", now);
      UpsertFee(context, schoolId, "家庭项目家长不参加课程减免｜4至6周", 250m, UsdCurrencyId, "每位不参加课程的家长减250美元；须报名时确定，不能恢复、增加或转让", now);
      UpsertFee(context, schoolId, "家庭项目家长不参加课程减免｜8至10周", 350m, UsdCurrencyId, "每位不参加课程的家长减350美元；须报名时确定，不能恢复、增加或转让", now);
      UpsertFee(context, schoolId, "家庭项目家长不参加课程减免｜12周起", 500m, UsdCurrencyId, "每位不参加课程的家长减500美元；须报名时确定，不能恢复、增加或转让", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedAnjSingleRoomCommissionPolicyAsync(AppDbContext context)
    {
      const string policyCode = "ANJ_SINGLE_ROOM_2026_11_01";
      if (context.SchoolCommissionPolicies.Any(x => x.PolicyCode == policyCode)) return;

      var school = context.Schools.FirstOrDefault(x => x.Id == AnjSchoolId ||
        x.Name == AnjSchoolName || x.Name == LegacyAnjSchoolName);
      if (school == null) return;

      var policy = new SchoolCommissionPolicy
      {
        Id = Guid.NewGuid(),
        SchoolId = school.Id,
        PolicyCode = policyCode,
        Title = "A&J 单人间佣金基数调整",
        EffectiveRegistrationDate = new DateTime(2026, 11, 1),
        NewStudentsOnly = true,
        CommissionRate = 0.30m,
        CurrencyCode = "USD",
        FormulaNote = "[学费 + 单人间佣金基数1,350美元 − 学校优惠] × 30%；1,350美元为通知所列单人间4周房价对应的佣金计算基数，不是学生住宿收费。",
        ScopeNote = "仅记录通知明确的2026年11月1日及以后新生报名、所列单人间房型。续课、其他房型、多人共住套房、跨周数/分段、学校优惠的具体归属及思达95折是否影响佣金，通知未明确；自动核对前须与学校确认，不能自行推断。",
        Source = "A&J e-Edu Academy 中文经理 Darren 的合作伙伴通知（2026年9月收到）",
        SourceNotice = """
          各位合作伙伴，大家好！🌻

          这里有一份关于 A&J e-Edu Academy 单人间宿舍佣金政策调整的官方通知。

          鉴于目前学校单人间房源非常有限且需求持续走高，为了保证学校运营的可持续性与高效性，我们将对单人间的佣金计算结构进行调整。具体内容如下：

          生效日期：本次调整适用于自2026年11月1日及以后的所有新生报名。

          单人间佣金计算调整方案：
          佣金比例：30%
          佣金计算基数：统一调整为1,350美元（此基数对应目前最高价位的双人间标准）

          各单人间房型计算明细对照：
          Deluxe Single：房间价格1,450美元 → 佣金计算基数1,350美元
          Premium Suite Single：房间价格2,100美元 → 佣金计算基数1,350美元
          Premium Single：房间价格1,650美元 → 佣金计算基数1,350美元
          Premium Studio Single：房间价格1,650美元 → 佣金计算基数1,350美元
          Eco Villa Single：房间价格2,300美元 → 佣金计算基数1,350美元

          佣金计算公式参考：[学费 + 1,350美元 − 学校优惠] × 30%

          非常感谢各位一直以来对A&J的理解与配合！我们将一如既往地与大家保持公平且长久的合作，为学生们提供最优质的服务。

          如有任何关于新政策的疑问，欢迎大家随时在群里或私聊与我沟通！

          Darren
          A&J e-Edu Academy 中文经理
          """,
        RecordedAt = DateTime.UtcNow,
      };

      foreach (var room in new (string Code, string Name, decimal Price, string? Note)[]
      {
        ("deluxe-single", "Deluxe Single", 1450m, null),
        ("premium-suite", "Premium Suite Single", 2100m, "仅单人入住适用；该房型在公开报价中还支持两人共住，双人情形未获本通知确认。"),
        ("premium-single", "Premium Single", 1650m, null),
        ("premium-studio-single", "Premium Studio Single", 1650m, null),
        ("eco-villa-single", "Eco Villa Single", 2300m, null),
      })
      {
        policy.RoomBases.Add(new SchoolCommissionRoomBasis
        {
          Id = Guid.NewGuid(),
          RoomCode = room.Code,
          RoomName = room.Name,
          PublishedRoomPriceFourWeeks = room.Price,
          CommissionBasisFourWeeks = 1350m,
          Note = room.Note,
        });
      }

      context.SchoolCommissionPolicies.Add(policy);
      await context.SaveChangesAsync();
    }

    private static async Task SeedBtesPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == BtesSchoolId ||
        x.Name == BtesSchoolName ||
        x.Name == "BTES English Academy" ||
        x.Name == "Brainy Tutelage English School");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = BtesSchoolId,
          Name = BtesSchoolName,
          CreatedDate = new DateTime(2022, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = BtesSchoolName;
      }

      var schoolId = school.Id;
      const string priceNote = "BTES 2026正式价目表；住宿型1/2/3周分别按4周课程与住宿价格的40%/65%/85%，4周以上按比例；Walk-in指走读并按官方每周课程价；普通方案先计算2026淡季优惠，再对优惠后的课程与住宿金额计算思达95折，只有1,000美元ALL IN ONE套餐不再计算95折。";

      UpsertLesson(context, schoolId, "Chill", 4, 740m, "一对一4节：口说、听力、阅读、写作各1节", now, priceNote);
      UpsertLesson(context, schoolId, "Speak Up", 4, 800m, "一对一4节 + 小团体2节 + 大团体2节", now, priceNote);
      UpsertLesson(context, schoolId, "Speak More", 4, 900m, "一对一6节 + 小团体1节 + 大团体1节", now, priceNote);
      UpsertLesson(context, schoolId, "Talkative", 4, 1000m, "一对一8节", now, priceNote);
      UpsertLesson(context, schoolId, "Junior (5-9Y)", 4, 900m, "一对一4节 + 团体课4节", now, $"{priceNote} 适用5至9岁；5至7岁须有家长或监护人同行。");
      UpsertLesson(context, schoolId, "Junior (10-14Y)", 4, 900m, "一对一4节 + 团体课4节", now, $"{priceNote} 适用10至14岁。");
      UpsertLesson(context, schoolId, "Parents / Guardian", 4, 740m, "一对一4节", now, $"{priceNote} 陪同家长或监护人课程，官方价格表不提供单人房组合。");
      UpsertLesson(context, schoolId, "Pre-TOEIC", 4, 980m, "TOEIC一对一4节 + ESL团体课4节", now, priceNote);
      UpsertLesson(context, schoolId, "TOEIC", 4, 980m, "TOEIC一对一4节 + 大团体2节 + Clinic考题分析2节", now, $"{priceNote} 至少4周；正规班入学参考TOEIC 500分。");
      UpsertLesson(context, schoolId, "Pre-IELTS", 4, 980m, "IELTS一对一4节 + ESL团体课4节", now, priceNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 980m, "IELTS一对一4节 + 团体课2节 + Clinic考题分析2节", now, $"{priceNote} 至少4周；正规班入学参考IELTS 4.0。");
      UpsertLesson(context, schoolId, "Business English", 4, 980m, "一对一5节 + 商务新闻、商务文法、演讲团体课各1节", now, $"{priceNote} 4至12周。");
      UpsertLesson(context, schoolId, "BTES ESL ALL IN ONE", 4, 1000m, "一对一4节 + 团体课2节 + 四人房", now, "2026/08/23至2027/01/16完整就学；固定4周；含注册、课程、四人房及海报列明的SSP、SSP E-Card、学生证、宿舍管理、水费和教材；电费、接机及押金另计；不叠加其它优惠。");

      UpsertRoom(context, schoolId, "单人房 / Single", 4, 1000m, "BTES 2026校内住宿；基础电费500比索/周", now);
      UpsertRoom(context, schoolId, "双人房 / Twin", 4, 800m, "BTES 2026校内住宿；部分房间窗户朝走廊；基础电费400比索/周", now);
      UpsertRoom(context, schoolId, "三人房 / Triple", 4, 750m, "BTES 2026校内住宿；有一张上下铺；基础电费300比索/周", now);
      UpsertRoom(context, schoolId, "四人房 / Quadruple", 4, 650m, "BTES 2026校内住宿；基础电费200比索/周", now);
      UpsertRoom(context, schoolId, "走读 / Walk-in", 1, 0m, "只参加课程、不住宿；按各课程官方走读每周价计费", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "一次性费用；老学员免收；ALL IN ONE已经包含；不参与淡季折扣", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/07/04–08/28每名学生每个实际重叠学习周加收60美元；同一周课程与住宿只计一次；不参与任何优惠", now);
      UpsertFee(context, schoolId, "未成年管理费", 100m, UsdCurrencyId, "8至17岁无家长同行时每4周100美元；5至7岁须有家长或监护人同行", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "每6个月；更换学校通常需要重新办理", now);
      UpsertFee(context, schoolId, "SSP E-Card", 4500m, PhpCurrencyId, "一次性办理", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4000m, PhpCurrencyId, "停留超过59天时预估办理", now);
      UpsertFee(context, schoolId, "学生证", 300m, PhpCurrencyId, "一次性费用；遗失补办另收300比索", now);
      UpsertFee(context, schoolId, "周末接机", 1200m, PhpCurrencyId, "宿务机场每人每次；可选", now);
      UpsertFee(context, schoolId, "工作日接机", 1500m, PhpCurrencyId, "宿务机场每人每次；可选；送机同为1500比索", now);
      UpsertFee(context, schoolId, "水费", 300m, PhpCurrencyId, "每住宿周；走读不收", now);
      UpsertFee(context, schoolId, "宿舍管理费", 500m, PhpCurrencyId, "每住宿周；走读不收", now);
      UpsertFee(context, schoolId, "单人房基础电费", 500m, PhpCurrencyId, "每住宿周；每周超过20kW部分另收25比索/kW", now);
      UpsertFee(context, schoolId, "双人房基础电费", 400m, PhpCurrencyId, "每住宿周；每周超过20kW部分另收25比索/kW", now);
      UpsertFee(context, schoolId, "三人房基础电费", 300m, PhpCurrencyId, "每住宿周；每周超过20kW部分另收25比索/kW", now);
      UpsertFee(context, schoolId, "四人房基础电费", 200m, PhpCurrencyId, "每住宿周；每周超过20kW部分另收25比索/kW", now);
      UpsertFee(context, schoolId, "教材费（4周）", 2000m, PhpCurrencyId, "1/2/3/4周分别为1000/1400/1700/2000比索；5周起后续教材每本约250至500比索", now);
      UpsertFee(context, schoolId, "房间押金", 2000m, PhpCurrencyId, "每人；毕业前按学校检查及扣费规则退还；不计入当地费用合计", now);
      UpsertFee(context, schoolId, "第一次签证延期", 5130m, PhpCurrencyId, "按30天初始旅游签证后的第一次延期参考", now);
      UpsertFee(context, schoolId, "第二次签证延期", 6400m, PhpCurrencyId, "第二次延期参考", now);
      UpsertFee(context, schoolId, "第三次及以后签证延期", 4430m, PhpCurrencyId, "每次延期参考", now);
      UpsertFee(context, schoolId, "ECC", 700m, PhpCurrencyId, "停留超过6个月时按学校与移民局要求办理", now);
      UpsertFee(context, schoolId, "额外住宿单人房", 2000m, PhpCurrencyId, "每晚，含餐食、宿舍管理与电费；须确认空房", now);
      UpsertFee(context, schoolId, "额外住宿双人房", 1800m, PhpCurrencyId, "每晚，含餐食、宿舍管理与电费；须确认空房", now);
      UpsertFee(context, schoolId, "额外住宿三人或四人房", 1500m, PhpCurrencyId, "每晚，含餐食、宿舍管理与电费；须确认空房", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedIuPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == IuSchoolId ||
        x.Name == IuSchoolName ||
        x.Name == "IU English Academy");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = IuSchoolId,
          Name = IuSchoolName,
          CreatedDate = new DateTime(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = IuSchoolName;
      }

      var schoolId = school.Id;
      const string lessonNote = "IU 2026官方价目表；1/2/3周按4周价的40%/60%/80%计算，4周以上按比例计算。校方淡季海报有效期为2026/08/23–2027/01/09，学生须在2027/01/16前结业；同日期课程与校内住宿满4周时可用校方组合价，不叠加思达启航或其它中介优惠。";

      UpsertLesson(context, schoolId, "Light ESL", 4, 750m, "一对一4课时 + 选修课或自习", now, lessonNote);
      UpsertLesson(context, schoolId, "Power Speaking 4", 4, 850m, "一对一4课时 + 团体课4课时 + 选修课或自习", now, lessonNote);
      UpsertLesson(context, schoolId, "Power Speaking 6", 4, 1000m, "一对一6课时 + 团体课2课时 + 选修课或自习", now, lessonNote);
      UpsertLesson(context, schoolId, "Power Speaking 8", 4, 1150m, "一对一8课时 + 选修课或自习", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEIC", 4, 950m, "一对一4课时 + 团体课4课时", now, lessonNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1000m, "一对一4课时 + 团体课4课时 + 选修课或自习", now, lessonNote);
      UpsertLesson(context, schoolId, "8周 IELTS保证班", 4, 1200m, "一对一6课时 + 团体课2课时 + 选修课或自习；固定8周", now, lessonNote);
      UpsertLesson(context, schoolId, "12周 IELTS保证班", 4, 1133m, "一对一6课时 + 团体课2课时 + 选修课或自习；固定12周", now, lessonNote);
      UpsertLesson(context, schoolId, "商务英语4", 4, 950m, "一对一4课时 + 团体课4课时", now, lessonNote);
      UpsertLesson(context, schoolId, "商务英语6", 4, 1100m, "一对一6课时 + 团体课2课时", now, lessonNote);
      UpsertLesson(context, schoolId, "儿童（7~12岁）", 4, 900m, "一对一4课时 + 团体课2课时 + 活动课2课时", now, lessonNote);
      UpsertLesson(context, schoolId, "青少年（13~15岁）", 4, 900m, "一对一4课时 + 团体课4课时", now, lessonNote);
      UpsertLesson(context, schoolId, "Beginner 4", 4, 850m, "一对一4课时 + 团体课4课时", now, lessonNote);
      UpsertLesson(context, schoolId, "Beginner 6", 4, 1000m, "一对一6课时 + 团体课2课时", now, lessonNote);
      UpsertLesson(context, schoolId, "Fitness English", 4, 1050m, "一对一4课时 + 健身课3课时", now, lessonNote);
      RemoveLesson(context, schoolId, "6周 IELTS保证班", 4);
      RemoveLesson(context, schoolId, "健身英文", 4);
      RemoveLesson(context, schoolId, "监护人", 4);

      UpsertRoom(context, schoolId, "校内单人房", 4, 950m, "隐私最好，热门档期需尽早确认", now);
      UpsertRoom(context, schoolId, "校内双人房", 4, 800m, "淡季海报标注2026/09/13起开放名额，实际以学校空房为准", now);
      UpsertRoom(context, schoolId, "校内三人房", 4, 700m, "淡季海报标注2026/09/13起开放名额，实际以学校空房为准", now);
      UpsertRoom(context, schoolId, "校内四人房", 4, 600m, "仅限家庭", now);
      UpsertRoom(context, schoolId, "校外单人房", 4, 1400m, "不适用本次淡季组合价", now);
      UpsertRoom(context, schoolId, "校外双人房", 4, 950m, "不适用本次淡季组合价", now);

      UpsertIuIclLocalFees(context, schoolId, now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedIclPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == IclSchoolId || x.Name == IclSchoolName || x.Name == "ICL English Academy" || x.Name == "I Crazy Learning Academy");
      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School { Id = IclSchoolId, Name = IclSchoolName, CreatedDate = new DateTime(2022, 1, 1, 0, 0, 0, DateTimeKind.Utc) };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = IclSchoolName;
      }

      var schoolId = school.Id;
      const string note = "ICL 2026官方价目表；1/2/3周按4周价的40%/60%/80%计算，4周以上按比例计算。校方淡季海报有效期为2026/08/23–2027/01/09，学生须在2027/01/16前结业；同日期课程与校内住宿满4周时可用校方组合价，不叠加思达启航或其它中介优惠。";
      UpsertLesson(context, schoolId, "Light Speaking", 4, 750m, "一对一4课时 + 选修课或自习", now, note);
      UpsertLesson(context, schoolId, "Power Speaking 4", 4, 850m, "一对一4课时 + 团体课4课时 + 选修课或自习", now, note);
      UpsertLesson(context, schoolId, "Power Speaking 6", 4, 1000m, "一对一6课时 + 团体课2课时 + 选修课或自习", now, note);
      UpsertLesson(context, schoolId, "Power Speaking 8", 4, 1150m, "一对一8课时 + 选修课或自习", now, note);
      UpsertLesson(context, schoolId, "TOEIC", 4, 950m, "一对一4课时 + 团体课4课时", now, note);
      UpsertLesson(context, schoolId, "IELTS", 4, 1000m, "一对一4课时 + 团体课4课时 + 选修课或自习", now, note);
      UpsertLesson(context, schoolId, "8周 IELTS保证班", 4, 1200m, "一对一6课时 + 团体课2课时 + 选修课或自习；固定8周", now, note);
      UpsertLesson(context, schoolId, "12周 IELTS保证班", 4, 1133m, "一对一6课时 + 团体课2课时 + 选修课或自习；固定12周", now, note);
      UpsertLesson(context, schoolId, "商务英语4", 4, 950m, "一对一4课时 + 团体课4课时", now, note);
      UpsertLesson(context, schoolId, "商务英语6", 4, 1100m, "一对一6课时 + 团体课2课时", now, note);
      UpsertLesson(context, schoolId, "青少年 7–12岁", 4, 900m, "一对一4课时 + 团体课2课时 + 2节活动课（科学与数学）+ 选修体育活动", now, note);
      UpsertLesson(context, schoolId, "青少年 13–15岁", 4, 900m, "一对一4课时 + 团体课4课时 + 选修体育活动", now, note);

      UpsertRoom(context, schoolId, "校内单人房", 4, 850m, "隐私最好，热门档期需尽早确认", now);
      UpsertRoom(context, schoolId, "校内双人房", 4, 750m, "适合同伴同行或想减少室友人数", now);
      UpsertRoom(context, schoolId, "校内三人房", 4, 700m, "淡季海报标注2026/10/04起开放名额，实际以学校空房为准", now);
      UpsertRoom(context, schoolId, "校内四人房", 4, 600m, "淡季海报标注2026/10/04起开放名额，实际以学校空房为准", now);
      UpsertRoom(context, schoolId, "校外单人房", 4, 1450m, "不适用本次淡季组合价", now);
      UpsertRoom(context, schoolId, "校外双人房", 4, 1050m, "不适用本次淡季组合价", now);
      UpsertRoom(context, schoolId, "校外三人房", 4, 950m, "不适用本次淡季组合价", now);
      UpsertIuIclLocalFees(context, schoolId, now);
      await context.SaveChangesAsync();
    }

    private static void UpsertIuIclLocalFees(AppDbContext context, Guid schoolId, DateTime now)
    {
      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "一次性且不可退；符合校方淡季住宿组合价时免收，不叠加其它中介优惠", now);
      UpsertFee(context, schoolId, "SSP特别学习许可", 7800m, PhpCurrencyId, "一次性办理", now);
      UpsertFee(context, schoolId, "SSP E-Card", 4500m, PhpCurrencyId, "一次性办理", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4500m, PhpCurrencyId, "停留超过59天时随第2次签证延长办理", now);
      UpsertFee(context, schoolId, "机场接机", 800m, PhpCurrencyId, "一次性接机参考", now);
      UpsertFee(context, schoolId, "教材费预估", 2000m, PhpCurrencyId, "每本约250–600比索，最终以实际领取为准", now);
      UpsertFee(context, schoolId, "宿舍押金", 3000m, PhpCurrencyId, "退房无损坏且无欠费时按学校规则退还", now);
      UpsertFee(context, schoolId, "维护费", 400m, PhpCurrencyId, "每周", now);
      UpsertFee(context, schoolId, "电费", 500m, PhpCurrencyId, "每周含25千瓦时，超出按25比索/千瓦时", now);
      UpsertFee(context, schoolId, "洗衣费", 300m, PhpCurrencyId, "每周2次", now);
      UpsertFee(context, schoolId, "额外住宿", 1300m, PhpCurrencyId, "每人每晚", now);
      UpsertFee(context, schoolId, "第1次签证延长", 5500m, PhpCurrencyId, "5–8周，延长29天", now);
      UpsertFee(context, schoolId, "第2次签证延长", 6500m, PhpCurrencyId, "9–12周，延长1个月", now);
      UpsertFee(context, schoolId, "第3–5次签证延长", 5500m, PhpCurrencyId, "每次延长1个月", now);
    }

    private static async Task SeedCebuBlueOceanPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == CebuBlueOceanSchoolId ||
        x.Name == CebuBlueOceanSchoolName ||
        x.Name == "Cebu Blue Ocean Academy" ||
        x.Name == "CBOA");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CebuBlueOceanSchoolId,
          Name = CebuBlueOceanSchoolName,
          CreatedDate = new DateTime(2015, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = CebuBlueOceanSchoolName;
      }

      var schoolId = school.Id;
      const string priceNote = "Cebu Blue Ocean 2026年4周美元价格（2027/01/31前报名适用；2027/02/01起报名按2027年价格，见网站内容文档）；课程和住宿1/2/3周分别按4周价格的40%/65%/85%，4周以上按比例；所有思达启航学生免100美元注册费，课程与住宿先打95折，再扣学校固定优惠。";

      UpsertLesson(context, schoolId, "Light ESL", 4, 870m, "一对一4节", now, priceNote);
      UpsertLesson(context, schoolId, "Survival ESL", 4, 1050m, "一对一4节 + 小组课2节", now, $"{priceNote} Survival ESL每段最多4周。");
      UpsertLesson(context, schoolId, "Intensive ESL", 4, 970m, "一对一5节 + 小组课2节", now, priceNote);
      UpsertLesson(context, schoolId, "Power ESL 5", 4, 930m, "一对一5节", now, priceNote);
      UpsertLesson(context, schoolId, "Power ESL 7", 4, 1170m, "一对一7节", now, priceNote);
      UpsertLesson(context, schoolId, "Business English", 4, 1200m, "一对一5节 + 小组课2节", now, priceNote);
      UpsertLesson(context, schoolId, "TOEIC", 4, 1050m, "一对一5节 + 小组课2节", now, priceNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1130m, "一对一5节 + 小组课2节", now, priceNote);
      UpsertLesson(context, schoolId, "监护人课程", 4, 750m, "一对一3节（可转让一节课给小朋友）", now, priceNote);
      UpsertLesson(context, schoolId, "青少年课程（未满15岁）", 4, 1500m, "一对一5节 + 小组课2节", now, priceNote);
      UpsertLesson(context, schoolId, "Senior Course", 4, 1050m, "一对一4节 + 特色小组课", now, $"{priceNote} 适合40岁以上学生。");
      UpsertLesson(context, schoolId, "EBE", 4, 1250m, "一对一6节", now, "English for Business Executives，2027年新课程；2027/02/01起报名才可选，4周1,250美元。");

      UpsertRoom(context, schoolId, "校内双人间（海景）", 4, 1120m, "Cebu Blue Ocean 2025年4周住宿基础价格；校内海景双人房。", now);
      UpsertRoom(context, schoolId, "校内双人间（城景）", 4, 900m, "Cebu Blue Ocean 2025年4周住宿基础价格；校内城景双人房。", now);
      UpsertRoom(context, schoolId, "校内三人间（海景）", 4, 850m, "Cebu Blue Ocean 2025年4周住宿基础价格；校内海景三人房。", now);
      UpsertRoom(context, schoolId, "校外单人间（海景）", 4, 1600m, "Cebu Blue Ocean 2025年4周住宿基础价格；校外单人海景房。", now);
      UpsertRoom(context, schoolId, "校外豪华房型", 4, 1400m, "Cebu Blue Ocean 2025年4周住宿基础价格；校外豪华房型。", now);
      UpsertRoom(context, schoolId, "校外高级房型", 4, 1250m, "Cebu Blue Ocean 2025年4周住宿基础价格；校外高级房型。", now);
      UpsertRoom(context, schoolId, "校外情侣房（每人）", 4, 950m, "Cebu Blue Ocean 2027年新房型；每人4周950美元，须两人一起报名同住；2027/02/01起报名才可选。", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "一次性费用；所有通过思达启航报名的学生不限学习周数均减免100美元", now);
      UpsertFee(context, schoolId, "思达启航95折", 0.95m, UsdCurrencyId, "课程费与住宿费先按95折计算，再扣除学校固定优惠", now);
      UpsertFee(context, schoolId, "常规淡季优惠", 150m, UsdCurrencyId, "每名学生每满4个非旺季课程周减150美元；部分跨旺季时仅排除旺季课程周", now);
      UpsertFee(context, schoolId, "12周额外优惠", 100m, UsdCurrencyId, "每名学生课程累计满12周额外减100美元一次；旺季期间仍可使用", now);
      UpsertFee(context, schoolId, "长期优惠", 100m, UsdCurrencyId, "每名学生课程累计16周减100美元，之后每增加2周多减25美元；旺季期间仍可使用", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "2026/06/28–08/22每名学生每个重叠学习或住宿周加收40美元；同一周课程与住宿只计一次；家庭课程旺季另行报价；不参与优惠", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/06/27–08/21每名学生每个重叠学习或住宿周加收60美元；同一周课程与住宿只计一次；家庭课程旺季另行报价；不参与优惠", now);

      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "与本次学习时间对应；续费需要重新办理", now);
      UpsertFee(context, schoolId, "SSP-E CARD", 4500m, PhpCurrencyId, "1年有效期", now);
      UpsertFee(context, schoolId, "ACR-I CARD", 4000m, PhpCurrencyId, "1年有效期", now);
      UpsertFee(context, schoolId, "第1次签证续签累计", 5140m, PhpCurrencyId, "续签1次累计费用；每次续签增加30天", now);
      UpsertFee(context, schoolId, "第2次签证续签累计", 11550m, PhpCurrencyId, "续签2次累计费用；每次续签增加30天", now);
      UpsertFee(context, schoolId, "第3次签证续签累计", 15990m, PhpCurrencyId, "续签3次累计费用；每次续签增加30天", now);
      UpsertFee(context, schoolId, "第4次起每次签证续签预估", 5140m, PhpCurrencyId, "第4次及以后每增加一次暂加5,140比索", now);
      UpsertFee(context, schoolId, "住宿费押金", 1000m, PhpCurrencyId, "每人每住宿周；水电费从押金中扣除；不计入学杂费合计", now);
      UpsertFee(context, schoolId, "校内水电费", 0m, PhpCurrencyId, "按实际使用情况结算；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "校外水电费", 1000m, PhpCurrencyId, "每人每住宿周；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "选修课最低", 300m, PhpCurrencyId, "每2周300–800比索；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "选修课最高", 800m, PhpCurrencyId, "每2周300–800比索；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "普通教材费最低", 1100m, PhpCurrencyId, "普通课程每4周约1,100–1,500比索", now);
      UpsertFee(context, schoolId, "普通教材费最高", 1500m, PhpCurrencyId, "普通课程每4周约1,100–1,500比索", now);
      UpsertFee(context, schoolId, "IELTS教材费", 2500m, PhpCurrencyId, "IELTS课程每4周约2,500比索", now);
      UpsertFee(context, schoolId, "洗衣费", 200m, PhpCurrencyId, "每7公斤每次；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "宿务马克坦机场接机", 1200m, PhpCurrencyId, "每人；周六10:00至周日凌晨2:00；4周学杂费参考项目", now);
      UpsertFee(context, schoolId, "学生证", 300m, PhpCurrencyId, "每名学生一次", now);
      UpsertFee(context, schoolId, "管理费", 500m, PhpCurrencyId, "每名学生每停留周", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedGlcPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == GlcSchoolId ||
        x.Name == GlcSchoolName ||
        x.Name == "Global Language Cebu" ||
        x.Name == "GLC");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = GlcSchoolId,
          Name = GlcSchoolName,
          CreatedDate = new DateTime(2011, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }

      var schoolId = school.Id;
      UpsertLesson(context, schoolId, "Light Power Speaking", 1, 165m, "1:1三节 + 小组两节（选修课）", now, "15岁以上；住宿费另加。");
      UpsertLesson(context, schoolId, "Power Speaking", 1, 215m, "1:1四节 + 小组两节（选修课）", now, "适合第一次游学、基础听说训练和想平衡学习与自由时间的学生。");
      UpsertLesson(context, schoolId, "Intensive Power Speaking", 1, 270m, "1:1五节 + 小组两节（选修课）", now, "适合想增加一对一比例、短期集中补弱项和提高输出频率的学生。");
      UpsertLesson(context, schoolId, "Ultra7 Power Speaking", 1, 375m, "1:1七节 + 小组一节（选修课）", now, "适合时间有限、想让课程几乎全部围绕个人弱点安排的学生。");
      UpsertLesson(context, schoolId, "Ultra Sparta ESL", 1, 280m, "一对一5节 + 小组3节 + 词汇与写作测试 + 晚课2节 + 自习1节 + 周六上午课程", now, "斯巴达管理学生只能选择副楼住宿。");
      UpsertLesson(context, schoolId, "Family Package 2", 1, 410m, "1:1八节（青少年与监护人共享）+ 监护人小组两节", now, "小孩5-11岁，青少年12-14岁。");
      UpsertLesson(context, schoolId, "Family Package 3", 1, 590m, "1:1十二节（青少年与监护人共享）+ 监护人小组两节", now, "小孩5-11岁，青少年12-14岁。");
      UpsertLesson(context, schoolId, "Family Package 4", 1, 775m, "1:1十六节（青少年与监护人共享）+ 监护人小组两节", now, "小孩5-11岁，青少年12-14岁。");
      UpsertLesson(context, schoolId, "Kids English 6", 1, 335m, "1:1六节", now, "适合5-11岁儿童。");
      UpsertLesson(context, schoolId, "Kids English 7", 1, 400m, "1:1七节", now, "适合5-11岁儿童。");
      UpsertLesson(context, schoolId, "Kids English 8", 1, 465m, "1:1八节", now, "适合5-11岁儿童。");
      UpsertLesson(context, schoolId, "Junior Power Speaking 6", 1, 325m, "1:1六节", now, "适合12-14岁青少年。");
      UpsertLesson(context, schoolId, "Junior Power Speaking 7", 1, 375m, "1:1七节", now, "适合12-14岁青少年。");
      UpsertLesson(context, schoolId, "Junior Power Speaking 8", 1, 430m, "1:1八节", now, "适合12-14岁青少年。");
      UpsertLesson(context, schoolId, "General IELTS", 1, 240m, "1:1四节 + 小组两节 + 选修课", now, "需确认英文程度、教材和开课安排。");
      UpsertLesson(context, schoolId, "Intensive IELTS", 1, 300m, "1:1五节 + 小组两节 + 选修课", now, "需确认英文程度、教材和开课安排。");
      UpsertLesson(context, schoolId, "Ultra8 IELTS", 1, 430m, "1:1八节 + 选修课", now, "需确认英文程度、教材和开课安排。");
      UpsertLesson(context, schoolId, "Ultra IELTS斯巴达", 1, 355m, "一对一5节 + 小组3节（雅思强制）+ 词汇与写作测试 + 晚课2节 + 自习1节 + 周六上午模考", now, "斯巴达管理学生只能选择副楼住宿。");
      UpsertLesson(context, schoolId, "Business course", 1, 300m, "1:1四节 + 小组两节（选修课）", now, "住宿费与当地费用另加。");
      UpsertLesson(context, schoolId, "Ultra7 Business", 1, 465m, "1:1七节 + 小组一节（选修课）", now, "住宿费与当地费用另加。");

      UpsertRoom(context, schoolId, "主楼豪华单人间", 1, 645m, "斯巴达管理学生不能选择主楼住宿。", now);
      UpsertRoom(context, schoolId, "主楼单人间", 1, 385m, "斯巴达管理学生不能选择主楼住宿。", now);
      UpsertRoom(context, schoolId, "主楼双人间", 1, 270m, "斯巴达管理学生不能选择主楼住宿。", now);
      UpsertRoom(context, schoolId, "主楼三人间", 1, 220m, "适合控制预算；斯巴达管理学生不能选择主楼住宿。", now);
      UpsertRoom(context, schoolId, "副楼双人间", 1, 250m, "斯巴达管理学生只能选择副楼住宿。", now);
      UpsertRoom(context, schoolId, "副楼单人间", 1, 360m, "斯巴达管理学生只能选择副楼住宿。", now);

      UpsertFee(context, schoolId, "注册费", 120m, UsdCurrencyId, "一次性费用，老学员返校免费", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 8000m, PhpCurrencyId, "每人预估；移民局收取，按报名学习时长办理，续费及换校需要重新办理。", now);
      UpsertFee(context, schoolId, "SSP-E CARD", 4500m, PhpCurrencyId, "每人一次，入学和SSP同时办理。", now);
      UpsertFee(context, schoolId, "ACR-I CARD 外国人身份证", 4000m, PhpCurrencyId, "每人一次；按59天签证预估，第一次续签时计入，实际以办理要求为准。", now);
      UpsertFee(context, schoolId, "管理费", 6000m, PhpCurrencyId, "每人每4周预估，含ID、餐食、洗衣、房间清洁等。", now);
      UpsertFee(context, schoolId, "水费", 2000m, PhpCurrencyId, "每人每4周预估，实际以学校收费为准。", now);
      UpsertFee(context, schoolId, "电费", 2000m, PhpCurrencyId, "每人每4周预估，实际按20比索/度/人结算。", now);
      UpsertFee(context, schoolId, "签证续签", 4670m, PhpCurrencyId, "按59天初始签证预估，之后每次续签30天，均暂按每人4,670比索估算；实际以学校及移民局办理为准。", now);
      UpsertFee(context, schoolId, "教材费（英语课程）", 3000m, PhpCurrencyId, "ESL课程每人1–8周约3,000比索，其他英语课程暂作同额预估；不同课程及学习进度以实际购买为准。", now);
      UpsertFee(context, schoolId, "教材费（雅思）", 5000m, PhpCurrencyId, "雅思课程每人1–4周约5,000比索，以到校后实际购买为准。", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "每人预估，可抵扣电费，离校按学校实际结算；不计入学杂费合计。", now);
      UpsertFee(context, schoolId, "宿务马克坦机场接机", 1750m, PhpCurrencyId, "2026年4月5日至2027年1月2日期间报名满4周，所有课程均可享周日免费接机一次；非周日接机仍收1,750比索/次。报名期外仍可按符合条件的学校年度优惠赠送周日接机，否则按1,750比索/次预估。", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedCurrenciesAsync(AppDbContext context)
    {
      UpsertCurrency(context, UsdCurrencyId, "USD", "$");
      UpsertCurrency(context, 2, "GBP", "£");
      UpsertCurrency(context, CnyCurrencyId, "CNY", "¥");
      UpsertCurrency(context, 4, "EUR", "€");
      UpsertCurrency(context, PhpCurrencyId, "PHP", "₱");
      UpsertCurrency(context, KrwCurrencyId, "KRW", "₩");
      UpsertCurrency(context, JpyCurrencyId, "JPY", "¥");
      UpsertCurrency(context, NtdCurrencyId, "NTD", "NT$");

      await context.SaveChangesAsync();
    }

    private static void UpsertCurrency(AppDbContext context, int id, string code, string symbol)
    {
      var currency = context.SchoolCurrency.FirstOrDefault(x => x.Id == id);

      if (currency == null)
      {
        context.SchoolCurrency.Add(new XiaoJuanSchoolPayment.Server.Data.Models.Currency { Id = id, CurrencyCode = code, Symbol = symbol });
        return;
      }

      currency.CurrencyCode = code;
      currency.Symbol = symbol;
    }

    private static async Task SeedCiaPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == CiaSchoolId || x.Name == CiaSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CiaSchoolId,
          Name = CiaSchoolName,
          CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = CiaSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string ciaLessonNote = "CIA官方2026课程费为基础价；2026/9/1起报名且2027/1/1起入学时使用2027新课程费。1/2/3周分别按4周课程费和住宿费的40%/60%/80%计算；Callan ESL的2027官方详细价目表仍为USD1,050；最终以学校正式账单为准";

      UpsertLesson(context, schoolId, "Regular ESL", 4, 900m, "基础综合提升；Light ESL需出发前申请", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Intensive ESL", 4, 1000m, "增加一对一课时，适合短期强化", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Power Intensive", 4, 1100m, "一对一比例最高，适合集中补弱项", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Pre-TOEIC", 4, 1000m, "无入学分数要求，托业基础与题型训练", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Regular", 4, 1000m, "托业常规备考与模拟考试", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Guarantee", 4, 1000m, "12周托业600/700/800/900分保证班", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Pre-IELTS", 4, 1050m, "无入学分数要求，雅思基础与四科训练", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "IELTS Regular", 4, 1050m, "雅思常规备考与模拟考试", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee", 4, 1050m, "12周雅思5.5/6.0/6.5/7.0分保证班", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Business", 4, 1050m, "商务沟通、演示、会议与职场写作", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Working Holiday", 4, 950m, "生存英语、求职准备与海外生活沟通", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "Callan ESL", 4, 1050m, "高频问答、即时纠错与快速口语反应", now, ciaLessonNote);
      UpsertLesson(context, schoolId, "College Immersion", 4, 1000m, "大学校园沉浸体验；IAU一次性注册费另计50美元", now, ciaLessonNote);

      RemoveLesson(context, schoolId, "CALLAN", 4);
      RemoveLesson(context, schoolId, "CERTIFIED UNIVERSITY", 4);
      RemoveLesson(context, schoolId, "亲子青少年", 4);
      RemoveLesson(context, schoolId, "亲子监护人", 4);
      RemoveLesson(context, schoolId, "Immersion 大学沉浸式课程", 4);

      RemoveRoom(context, schoolId, "单人间 P-1", 4);
      RemoveRoom(context, schoolId, "单人间 S-1", 4);
      UpsertRoom(context, schoolId, "豪华单人间 P-1", 4, 1700m, "豪华单人间多了一个电磁炉，可以简单加热食物", now);
      UpsertRoom(context, schoolId, "标准单人间 S-1", 4, 1500m, "标准单人间，适合重视独立空间的学生", now);
      UpsertRoom(context, schoolId, "校外单人间 PN-1", 4, 1700m, "在学校对面的4号楼", now);
      UpsertRoom(context, schoolId, "双人间 D-2", 4, 1100m, "双人间，适合朋友同行或希望平衡预算", now);
      UpsertRoom(context, schoolId, "三人间 D-3", 4, 850m, "预算比双人间更低", now);
      UpsertRoom(context, schoolId, "四人间 D-4", 4, 750m, "默认报价参考，预算压力较低", now);
      UpsertRoom(context, schoolId, "单人套房 SR-1", 4, 2500m, "套房房型，空间更完整", now);
      UpsertRoom(context, schoolId, "双人套房 SR-2", 4, 1400m, "套房房型，适合两人入住", now);
      UpsertRoom(context, schoolId, "三人套房 SR-3", 4, 1200m, "套房房型，适合小组同行", now);
      UpsertRoom(context, schoolId, "四人套房 SR-4", 4, 1100m, "套房房型，预算和空间较平衡", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；一次性报名注册费", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "前期支付费用；2026/06/14–08/08、2027/01/17–02/13（寒假4周）、2027/06/13–08/07（暑假8周）期间按课程与住宿实际覆盖周去重计收USD40/周；不参与折扣", now);
      UpsertFee(context, schoolId, "SSP", 8000m, PhpCurrencyId, "到校支付费用；没有菲律宾学生签证、工签或退休签等长期签证者需办理", now);
      RemoveFee(context, schoolId, "SSP E-card");
      UpsertFee(context, schoolId, "SSP E-CARD", 4500m, PhpCurrencyId, "到校支付费用；办理SSP时同时办理", now);
      RemoveFee(context, schoolId, "管理费");
      UpsertFee(context, schoolId, "综合管理费", 4000m, PhpCurrencyId, "到校支付费用；每4周PHP4,000 / 人", now);
      RemoveFee(context, schoolId, "水电费");
      UpsertFee(context, schoolId, "水费", 1000m, PhpCurrencyId, "到校支付费用；每4周PHP1,000", now);
      UpsertFee(context, schoolId, "电费", 2000m, PhpCurrencyId, "到校支付费用；每4周PHP2,000基础额度，超额另计", now);
      RemoveFee(context, schoolId, "教材费");
      UpsertFee(context, schoolId, "教材费（第一套）", 2000m, PhpCurrencyId, "到校支付费用；每套PHP2,000，通常约使用8周；教材本数按课程与学习进度发放", now);
      RemoveFee(context, schoolId, "学生证");
      UpsertFee(context, schoolId, "照片费", 200m, PhpCurrencyId, "到校支付费用；一次性照片费", now);
      RemoveFee(context, schoolId, "押金");
      UpsertFee(context, schoolId, "房间押金", 2500m, PhpCurrencyId, "到校支付费用；离校前按房间检查结果结算", now);
      RemoveFee(context, schoolId, "接机费");
      UpsertFee(context, schoolId, "周末接机", 1000m, PhpCurrencyId, "到校支付费用；宿务马克坦机场周末接机", now);
      UpsertFee(context, schoolId, "工作日接机", 1500m, PhpCurrencyId, "到校支付费用；宿务马克坦机场工作日接机", now);
      UpsertFee(context, schoolId, "ACR I-card", 4500m, PhpCurrencyId, "到校支付费用；30天旅游签证者第一次延签时办理；59天旅游签证者学习超过8周时办理", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedEvPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == EvSchoolId || x.Name == EvSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = EvSchoolId,
          Name = EvSchoolName,
          CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = EvSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;

      RemoveLesson(context, schoolId, "ESL Classic", 4);
      RemoveLesson(context, schoolId, "Senior ESL", 4);
      RemoveLesson(context, schoolId, "强化口说6", 4);
      RemoveLesson(context, schoolId, "强化口说8", 4);

      const string evLessonNote = "EV 2026年4周课程费；1周40%、2周65%、3周85%，4周以上按4周单价等比例计算；最终以学校正式报价为准";
      UpsertLesson(context, schoolId, "斯巴达 Intensive ESL", 4, 1030m, "4节一对一 + 2节小团体课 + 2节大团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "强化口说6（斯巴达）", 4, 1230m, "6节一对一 + 1节小团体课 + 1节大团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "强化口说8（斯巴达）", 4, 1410m, "8节一对一 + 自习 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "常规雅思（斯巴达）", 4, 1150m, "4节一对一 + 2节小团体课 + 2节大团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "雅思保证班（斯巴达）", 4, 1290m, "1节早课 + 4节一对一 + 4节团体课 + 1节晚课 + 2节强化辅导；学术类雅思，8周起", now, evLessonNote);
      UpsertLesson(context, schoolId, "多益（斯巴达）", 4, 1150m, "4节一对一 + 4节团体课 + 自习 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "社交媒体英语（斯巴达）", 4, 1150m, "4节一对一 + 4节团体课 + 自习 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "商务英语（斯巴达）", 4, 1150m, "4节一对一 + 4节团体课 + 自习 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "半斯巴达 ESL", 4, 980m, "4节一对一 + 2节小团体课 + 2节大团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "强化口说6（半斯巴达）", 4, 1180m, "6节一对一 + 1节小团体课 + 1节大团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "强化口说8（半斯巴达）", 4, 1360m, "8节一对一 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "多益（半斯巴达）", 4, 1100m, "4节一对一 + 4节团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "商务英语（半斯巴达）", 4, 1100m, "4节一对一 + 4节团体课 + 选修课", now, evLessonNote);
      UpsertLesson(context, schoolId, "社交媒体英语（半斯巴达）", 4, 1100m, "4节一对一 + 4节团体课 + 选修课", now, evLessonNote);

      RemoveRoom(context, schoolId, "双人间A（面对泳池）", 4);
      RemoveRoom(context, schoolId, "双人间B", 4);
      RemoveRoom(context, schoolId, "四人间", 4);
      const string evRoomNote = "EV 2026年4周食宿费；含一日三餐和房间清洁";
      UpsertRoom(context, schoolId, "单人间", 4, 1400m, evRoomNote, now);
      UpsertRoom(context, schoolId, "双人间", 4, 1030m, evRoomNote, now);
      UpsertRoom(context, schoolId, "三人间", 4, 950m, "EV 2026年4周食宿费；校内住宿", now);
      UpsertRoom(context, schoolId, "四人间（上下铺）", 4, 900m, "EV 2026年4周食宿费；校内四人间，上下铺房型", now);
      UpsertRoom(context, schoolId, "校外公寓单人间", 4, 1550m, "EV 2026年4周食宿费；仅限半斯巴达课程，另计校外公寓管理费", now);
      UpsertRoom(context, schoolId, "校外公寓双人间", 4, 1150m, "EV 2026年4周食宿费；仅限半斯巴达课程，另计校外公寓管理费", now);

      RemoveFee(context, schoolId, "水电费");
      RemoveFee(context, schoolId, "设施维护费");
      RemoveFee(context, schoolId, "接机费");
      RemoveFee(context, schoolId, "保证金");
      RemoveFee(context, schoolId, "洗衣费");
      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；一次性报名注册费，不参与95折", now);
      UpsertFee(context, schoolId, "旺季附加费", 60m, UsdCurrencyId, "前期支付费用；2027/07/04–2027/08/28按每名学生实际重叠学习周收取USD60/周；同一周课程与住宿只计一次；不参与95折及其他优惠", now);
      UpsertFee(context, schoolId, "未成年管理费", 100m, UsdCurrencyId, "前期支付费用；未满18岁学生USD100/4周，不参与95折", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "到校支付费用；特别学习许可，按学习时长办理", now);
      UpsertFee(context, schoolId, "SSP E-card", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR I-card", 4000m, PhpCurrencyId, "到校支付费用；在菲律宾停留超过59天（第9周起）须办理，只收一次", now);
      UpsertFee(context, schoolId, "ARP外国人登记", 300m, PhpCurrencyId, "到校支付费用；旅游签证首次续签时收取一次，长期签证也收取一次", now);
      UpsertFee(context, schoolId, "校内管理费", 500m, PhpCurrencyId, "到校支付费用；2026-08-10起仅校内住宿计收，每周500比索", now);
      UpsertFee(context, schoolId, "校外公寓管理费", 1000m, PhpCurrencyId, "到校支付费用；2026-08-10起仅校外公寓计收，每周1000比索", now);
      UpsertFee(context, schoolId, "电费", 500m, PhpCurrencyId, "到校支付费用；每周500比索含15kW，超出部分PHP20/kW", now);
      UpsertFee(context, schoolId, "水费", 300m, PhpCurrencyId, "到校支付费用；每周300比索", now);
      UpsertFee(context, schoolId, "签证续签", 5430m, PhpCurrencyId, "到校支付费用；30天签证第5周起续签，累计5430/11830/16260/20690/25120比索；59天签证第9周起续签，累计6700/11130/15560/19990比索", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "到校支付费用；每4周预估，按实际购买教材调整", now);
      UpsertFee(context, schoolId, "学生证", 500m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "宿务马克坦机场周日接机", 1200m, PhpCurrencyId, "到校支付费用；可选，也可自行打车，不计入默认学杂费合计", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "到校支付费用；1至3周PHP2000，4至8周PHP3000，9至24周PHP5000，无损坏及欠费时可退，不计入学杂费合计", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedSmeagCapitalPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == SmeagCapitalSchoolId ||
        x.Name == SmeagCapitalSchoolName ||
        x.Name == "SMEAG Capital Campus" ||
        x.Name == "菲律宾宿务SMEAG Capital语言学校");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = SmeagCapitalSchoolId,
          Name = SmeagCapitalSchoolName,
          CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = SmeagCapitalSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "SMEAG Capital 2026 China价目表；1周按45%、2周按65%、3周按85%，4周以上按4周单价等比例计算；最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "ESL常规（KET/PET/FCE）", 4, 840m, "4节一对一 + 2节小组课 + 3小时选修 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "ESL（CAE）", 4, 1320m, "4节一对一 + 2节小组课 + 3小时选修 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "ESL / Speaking Master（KET/PET/FCE）", 4, 1140m, "4节一对一 + 2节四人小组 + 2节选修（演讲/口语/商务）+ 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "ESL / Speaking Master（CAE）", 4, 1620m, "4节一对一 + 2节四人小组 + 2节特殊课（演讲/口语/商务）+ 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "ESL Junior 2", 4, 1140m, "5节一对一 + 2节讨论团体课 + 电影团体课 + 团体作业辅导", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEFL / IELTS（预备班）", 4, 1140m, "4节一对一 + 2节四人小组 + 2节八人小组 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEFL / IELTS（常规/12周保分）", 4, 1260m, "4节一对一 + 2节四人小组 + 2节八人小组 + 早晚斯巴达课；保分班须满足入学与模考要求", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEIC（预备班）", 4, 1080m, "4节一对一 + 2节小组课 + 2节选修 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEIC（常规/保分）", 4, 1140m, "4节一对一 + 2节小组课 + 2节选修 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "Business", 4, 1660m, "8节一对一 + 选修课 + 早晚斯巴达课", now, lessonNote);
      UpsertLesson(context, schoolId, "ESL Junior", 4, 840m, "4节一对一 + 2节讨论团体课 + 电影团体课 + 团体作业辅导；6至14岁", now, lessonNote);
      UpsertLesson(context, schoolId, "儿童课程", 4, 1540m, "4节一对一 + 4节团体课 + 2.5小时活动课（比如故事、游泳、跳舞、烹饪、艺术绘画等）；2至12岁（2至4岁Busybee，5至12岁Family Program）", now, lessonNote);
      UpsertLesson(context, schoolId, "监护人课程", 4, 840m, "4节一对一 + 2节小组课", now, lessonNote);

      UpsertRoom(context, schoolId, "校内单人间", 4, 1180m, "数量有限，热门档期需尽早确认", now);
      UpsertRoom(context, schoolId, "校内双人间", 4, 1020m, "适合同伴同行或希望减少室友人数", now);
      UpsertRoom(context, schoolId, "校内三人间", 4, 880m, "预算与生活空间比较平衡", now);
      UpsertRoom(context, schoolId, "校内四人间", 4, 780m, "默认报价参考房型", now);
      UpsertRoom(context, schoolId, "校内五人间", 4, 720m, "校内住宿中预算最低", now);
      UpsertRoom(context, schoolId, "校外酒店单人间", 4, 1420m, "学校合作的校外酒店；校外住宿无折扣", now);
      UpsertRoom(context, schoolId, "校外酒店双人间", 4, 1260m, "学校合作的校外酒店；校外住宿无折扣", now);
      UpsertRoom(context, schoolId, "校外酒店三人间", 4, 1120m, "学校合作的校外酒店；校外住宿无折扣", now);
      UpsertRoom(context, schoolId, "校外酒店四人间", 4, 1020m, "学校合作的校外酒店；校外住宿无折扣", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；一次性报名注册费，不参与折扣", now);
      UpsertFee(context, schoolId, "思达折扣", 0.9m, UsdCurrencyId, "前期支付费用；课程费9折，校内住宿费9折，校外住宿无折扣", now);
      UpsertFee(context, schoolId, "淡季优惠", 25m, UsdCurrencyId, "前期支付费用；2026/08/23至2027/01/01在校学习期间按重叠周数减USD25/周，适用于Capital全部课程", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "SMEAG 2027新版到校费用；续期时可能需要重新缴纳SSP", now);
      RemoveFee(context, schoolId, "SSP-I CARD");
      UpsertFee(context, schoolId, "SSP I-CARD", 4500m, PhpCurrencyId, "SMEAG 2027新版到校费用；入学时与SSP一并办理", now);
      RemoveFee(context, schoolId, "ACR-I CARD");
      UpsertFee(context, schoolId, "VISA I-CARD", 4500m, PhpCurrencyId, "SMEAG 2027新版到校费用；在菲停留60天及以上办理", now);
      RemoveFee(context, schoolId, "管理费");
      UpsertFee(context, schoolId, "Utilities设施使用费", 3000m, PhpCurrencyId, "SMEAG 2027新版到校费用；每4周收取", now);
      UpsertFee(context, schoolId, "水电费", 2400m, PhpCurrencyId, "SMEAG 2027新版到校费用；每4周收取，超额使用另行收费", now);
      UpsertFee(context, schoolId, "旅游签证续签", 5130m, PhpCurrencyId, "SMEAG 2027新版累计费用；8/12/16/20/24周分别为PHP5130/11530/15960/20390/24820", now);
      RemoveFee(context, schoolId, "书本教材费");
      UpsertFee(context, schoolId, "教材费（按课程）", 700m, PhpCurrencyId, "到校支付费用；每套约用4–6周，依学习进度购买；先计所选课程1套，后续按实另计。每套参考：亲子Family Program 2500比索、托福TOEFL 1500比索、托业TOEIC 1300比索、商务英语Business English 400比索、综合英语ESL 700比索、雅思IELTS 2500比索、口语强化Speaking Master 1500比索。托福/雅思合并课程按所选考试方向匹配教材费", now);
      UpsertFee(context, schoolId, "宿务马克坦机场接机", 1200m, PhpCurrencyId, "SMEAG 2027新版到校费用；可自由选择，也可自行打车，不计入学杂费合计", now);
      UpsertFee(context, schoolId, "押金", 2000m, PhpCurrencyId, "SMEAG 2027新版到校费用；含房间押金PHP1500、钥匙PHP300、电子钱包卡PHP200，无欠费及损坏时按学校规定退还，不计入学杂费合计", now);
      UpsertFee(context, schoolId, "2×2英寸照片", 0m, PhpCurrencyId, "入学准备1张；24周学生为ECC准备4张（5.08cm×5.08cm）", now);
      UpsertFee(context, schoolId, "护照照片", 0m, PhpCurrencyId, "用于学生档案，准备1张", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedIbreezePricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == IbreezeSchoolId ||
        x.Name == IbreezeSchoolName ||
        x.Name == LegacyIbreezeSchoolName ||
        x.Name == "IBREEZE");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = IbreezeSchoolId,
          Name = IbreezeSchoolName,
          CreatedDate = new DateTime(2012, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = IbreezeSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2012, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "I.BREEZE 2026年4周课程费；课程费和住宿费享思达9折；未满18岁按抵达日国际年龄判断并按Junior学费规则计算；最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "Intensive Speaking", 4, 770m, "一对一4节 + Activity 1节；以表达和辩论技巧为主", now, lessonNote);
      UpsertLesson(context, schoolId, "Light ESL", 4, 840m, "一对一4节 + 团体课2节 + Activity 1节", now, lessonNote);
      UpsertLesson(context, schoolId, "General Business & BEC", 4, 890m, "一对一4节 + 小组课2节 + 活动课1节；入学参考雅思3.5、托业350或I.BREEZE A2", now, lessonNote);
      UpsertLesson(context, schoolId, "Power ESL", 4, 990m, "一对一5节 + 团体课2节 + Special 1节 + Activity 1节", now, lessonNote);
      UpsertLesson(context, schoolId, "Intensive Beginner", 4, 990m, "一对一5节 + 团体课3节 + Activity 1节 + 词汇测试", now, lessonNote);
      UpsertLesson(context, schoolId, "IELTS Starter", 4, 990m, "一对一4节 + 团体课3节 + 活动课1节 + 每4周2次模考及解析；入学参考雅思2.5、托业250或校内A1", now, lessonNote);
      UpsertLesson(context, schoolId, "IELTS Target", 4, 1190m, "一对一5节 + 团体课3节 + 晚课2节 + 每周四模考及周三解析", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEIC Target", 4, 1020m, "一对一5节 + 团体课2节 + 选修课1节 + 每周五模考；入学参考雅思3.5、托业351或I.BREEZE A2", now, lessonNote);
      UpsertLesson(context, schoolId, "Junior English", 4, 1290m, "一对一4节 + 词汇/写作小组2节 + Activity 1节；5至14岁与家长同行", now, lessonNote);

      UpsertRoom(context, schoolId, "IB1四人房（上下铺）", 4, 720m, "校内主楼多人房，预算最低", now);
      UpsertRoom(context, schoolId, "IB1三人房", 4, 790m, "校内主楼三人房", now);
      UpsertRoom(context, schoolId, "IB1双人房", 4, 900m, "校内主楼双人房", now);
      UpsertRoom(context, schoolId, "IB1单人房", 4, 1270m, "校内主楼单人房，热门档期需早确认", now);
      UpsertRoom(context, schoolId, "IB2四人房", 4, 750m, "IB2多人房，适合兼顾环境与预算", now);
      UpsertRoom(context, schoolId, "IB2双人房", 4, 950m, "IB2双人房，按性别和入学日确认空房", now);
      UpsertRoom(context, schoolId, "IB2单人房", 4, 1320m, "IB2单人房，热门档期需早确认", now);
      UpsertRoom(context, schoolId, "校外公寓超级单人间", 4, 1420m, "1张大床，含卧室及客厅；包含水电、Wi-Fi、厨房及周一至周五定时接送", now);
      UpsertRoom(context, schoolId, "校外公寓标准单人间", 4, 1390m, "2张单人床；包含水电、Wi-Fi、厨房及周一至周五定时接送", now);
      UpsertRoom(context, schoolId, "校外公寓标准双人间", 4, 1050m, "2张单人床；包含水电、Wi-Fi、厨房及周一至周五定时接送", now);
      UpsertRoom(context, schoolId, "校外公寓超级双人间", 4, 1070m, "2间卧室，1张大床及2张单人床，可住3至5人；包含水电、Wi-Fi、厨房及周一至周五定时接送", now);
      UpsertRoom(context, schoolId, "校外公寓家庭房（3-5人）", 4, 890m, "3至5人家庭房；包含水电、Wi-Fi、厨房及周一至周五定时接送", now);

      UpsertFee(context, schoolId, "注册费", 150m, UsdCurrencyId, "一次性费用，老学员返校免费", now);
      UpsertFee(context, schoolId, "暑期附加费", 40m, UsdCurrencyId, "每周40美元；2026/06/28–08/15就读适用，2027年暂按06/27（周日）–08/14（周六）预估", now);
      UpsertFee(context, schoolId, "未成年监护费", 100m, UsdCurrencyId, "未满18岁且无父母陪同，每4周100美元；包含接机及每4周一次的跳岛费用", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "到校支付费用；特别学习许可证", now);
      UpsertFee(context, schoolId, "SSP E-CARD", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I CARD", 4000m, PhpCurrencyId, "到校支付费用；首次续签时办理", now);
      UpsertFee(context, schoolId, "维护管理费", 4000m, PhpCurrencyId, "到校支付费用；每4周收取", now);
      UpsertFee(context, schoolId, "校内电费", 2000m, PhpCurrencyId, "仅校内住宿计收；每4周2,000比索，每周含20度电，超额23比索/度；校外住宿已包含水电", now);
      UpsertFee(context, schoolId, "水费", 1000m, PhpCurrencyId, "仅校内住宿计收，每4周1,000比索；校外住宿已包含水电", now);
      UpsertFee(context, schoolId, "签证续签", 5140m, PhpCurrencyId, "到校支付费用；第1至5次参考5,140 / 6,410 / 4,440 / 5,040 / 4,440比索", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "每4周约2,000–3,000比索，先按2,000比索预估；依课程及学习进度实际购买", now);
      UpsertFee(context, schoolId, "学生证", 400m, PhpCurrencyId, "一次性费用", now);
      UpsertFee(context, schoolId, "宿舍押金", 3000m, PhpCurrencyId, "不足8周3,000比索，8周及以上5,000比索；无损坏及无欠费时可退", now);
      UpsertFee(context, schoolId, "机场接机", 30m, UsdCurrencyId, "可选；周日30美元，周六50美元；未成年监护费已含接机时不重复收费", now);
      UpsertFee(context, schoolId, "洗衣服务", 130m, PhpCurrencyId, "按实际使用计费；130比索/5kg", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedCellaPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var uni = context.Schools.FirstOrDefault(x =>
        x.Id == CellaUniSchoolId ||
        x.Name == CellaUniSchoolName ||
        x.Name == "CELLA Uni Sparta Campus" ||
        x.Name == "CELLA Uni");
      var premium = context.Schools.FirstOrDefault(x =>
        x.Id == CellaPremiumSchoolId ||
        x.Name == CellaPremiumSchoolName ||
        x.Name == "CELLA Premium Campus" ||
        x.Name == "CELLA Premium");

      if (uni == null)
      {
        uni = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CellaUniSchoolId,
          Name = CellaUniSchoolName,
          CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(uni);
      }
      else
      {
        uni.Name = CellaUniSchoolName;
        if (uni.CreatedDate == default) uni.CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc);
      }

      if (premium == null)
      {
        premium = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CellaPremiumSchoolId,
          Name = CellaPremiumSchoolName,
          CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(premium);
      }
      else
      {
        premium.Name = CellaPremiumSchoolName;
        if (premium.CreatedDate == default) premium.CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc);
      }

      const string commonLessonNote = "CELLA 2027年4周课程费（2026/11/01起报名适用）；1/2/3周按4周价格的40%/65%/85%计算；学校优惠后课程费、住宿费和家庭套餐再享思达启航9折（注册费除外）。";
      UpsertLesson(context, uni.Id, "Power Speaking 1", 4, 930m, "4节一对一课程＋3节小组课＋1节大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "Power Speaking 2", 4, 1180m, "6节一对一课程＋1节小组课＋1节大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "TOEIC Pre", 4, 1080m, "4节一对一课程＋3节ESL小组课＋1节ESL大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "TOEIC Intensive", 4, 1180m, "4节一对一课程＋3节小组课＋1节大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "IELTS Pre", 4, 1080m, "4节一对一课程＋3节ESL小组课＋1节ESL大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "IELTS Intensive", 4, 1180m, "4节一对一课程＋3节小组课＋1节大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote);
      UpsertLesson(context, uni.Id, "IELTS Guarantee", 4, 1380m, "6节一对一课程＋1节小组课＋1节大团体课＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote + "；只开8周或12周；入学条件、保证分数及指定入学日需向学校确认");
      UpsertLesson(context, uni.Id, "TESOL", 4, 1730m, "6节2:8课程＋2节线上学习＋晚课＋跟读训练＋选修课＋自习", now, commonLessonNote + "；每期4周，须在指定开课日入学并先通过线上面试");

      UpsertLesson(context, premium.Id, "Light ESL", 4, 830m, "3节一对一课程＋1节8人大团体课＋自习课（上午班或下午班）", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "Power Speaking 1", 4, 930m, "4节一对一课程＋3节4人小组课＋1节8人大团体课＋2节自习课", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "Power Speaking 2", 4, 1180m, "6节一对一课程＋1节4人小组课＋1节8人大团体课＋2节自习课", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "Business Preparation", 4, 1080m, "4节一对一课程＋3节4人ESL小组课＋1节8人ESL团体课＋2节自习课", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "Business Intensive", 4, 1180m, "4节一对一课程＋4节4人小组课＋2节自习课", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "ACE 空乘英语", 4, 1180m, "4节一对一课程＋3节4人小组课＋1节8人大团体课＋2节自习课", now, commonLessonNote + "；2027年起含外部专业培训中心的空乘及安全培训，带实习课程同价；入学条件需向学校确认");
      UpsertLesson(context, premium.Id, "Working Holiday", 4, 930m, "Working Holiday 1：3节一对一课程＋4节小组课＋可选实习训练", now, commonLessonNote);
      UpsertLesson(context, premium.Id, "Working Holiday 2", 4, 1080m, "课表以学校最新课程介绍为准", now, commonLessonNote);

      UpsertRoom(context, uni.Id, "Uni单人间", 4, 1370m, "Uni校内单人间；2027年4周住宿费", now);
      UpsertRoom(context, uni.Id, "Uni双人间", 4, 970m, "Uni校内双人间；2027年4周住宿费；适用2027淡季优惠", now);
      UpsertRoom(context, uni.Id, "Uni三人间", 4, 870m, "Uni校内三人间；2027年4周住宿费；适用2027淡季优惠", now);
      UpsertRoom(context, uni.Id, "Uni四人间", 4, 770m, "Uni校内四人间；2027年4周住宿费；适用2027淡季优惠，并为6+2／9+3指定房型", now);
      UpsertRoom(context, uni.Id, "JDN校外单人间", 4, 1370m, "JDN校外宿舍；2027年4周住宿费；空房与接驳需向学校确认", now);
      UpsertRoom(context, uni.Id, "JDN校外双人间", 4, 970m, "JDN校外宿舍；2027年4周住宿费；空房与接驳需向学校确认", now);
      UpsertRoom(context, uni.Id, "JDN校外三人间", 4, 870m, "JDN校外宿舍；2027年4周住宿费；空房与接驳需向学校确认", now);

      UpsertRoom(context, premium.Id, "Premium单人间", 4, 1670m, "Premium校内单人间；2027年4周住宿费", now);
      UpsertRoom(context, premium.Id, "Premium半单人间", 4, 1270m, "Premium校内半单人间；2027年4周住宿费", now);
      UpsertRoom(context, premium.Id, "Premium双人间", 4, 1070m, "Premium校内双人间；2027年4周住宿费；适用2027淡季优惠", now);
      UpsertRoom(context, premium.Id, "Premium四人间", 4, 870m, "Premium校内四人间；2027年4周住宿费；适用2027淡季优惠，并为6+2／9+3指定房型", now);
      UpsertRoom(context, premium.Id, "Premium六人间", 4, 670m, "2027年4周住宿费；2027/02/14–12/31入学并就读4／8／12周，课程和住宿七五折（暑期周除外，不与2027长期优惠同用）；2027/01/02前按活动价499美元／4周", now);
      // Lookup names keep the former Alicia label; the outside dormitory is STACIA HOTEL from 2027.
      UpsertRoom(context, premium.Id, "Alicia校外单人间", 4, 1670m, "STACIA HOTEL校外宿舍单人间；2027年4周住宿费；2027年起免押金，电费1,000比索／周；空房与通勤需向学校确认", now);
      UpsertRoom(context, premium.Id, "Alicia校外双人间", 4, 1070m, "STACIA HOTEL校外宿舍双人间；2027年4周住宿费；2027年起免押金，电费1,000比索／周；空房与通勤需向学校确认", now);

      // 2027 CELLA Family Package (school answer 2026-11-21: the 500-dollar family registration is inside the package price).
      const string familyNote = "CELLA 2027家庭套餐全家整包价，已含每户500美元注册费、课程、住宿、三餐，以及SSP、电子卡、电费、水费、管理费、洗衣、接机、学生证和教材；不含汇款手续费和超额电费；价格只有1–4周。";
      var familyPackages = new (string Name, string Description, decimal[] Prices)[]
      {
        ("家庭套餐校内双人家庭房（1位家长＋1位孩子）", "Premium校内宿舍家庭套餐；家长和孩子都上课", new[] { 2360m, 3835m, 5015m, 5900m }),
        ("家庭套餐校内三人家庭房（2位家长＋1位孩子）", "Premium校内宿舍家庭套餐；家长和孩子都上课", new[] { 3320m, 5395m, 7055m, 8300m }),
        ("家庭套餐校内三人家庭房（1位家长＋2位孩子）", "Premium校内宿舍家庭套餐；家长和孩子都上课", new[] { 3560m, 5785m, 7565m, 8900m }),
        ("家庭套餐校内四人家庭房（2位家长＋2位孩子）", "Premium校内宿舍家庭套餐；家长和孩子都上课", new[] { 4400m, 7150m, 9350m, 11000m }),
        ("家庭套餐校内四人家庭房（1位家长＋3位孩子）", "Premium校内宿舍家庭套餐；家长和孩子都上课", new[] { 4640m, 7540m, 9860m, 11600m }),
        ("家庭套餐STACIA校外双人家庭房（1位家长＋1位孩子）", "STACIA HOTEL家庭套餐；只含孩子课程", new[] { 1960m, 3185m, 4165m, 4900m }),
        ("家庭套餐STACIA校外三人家庭房（2位家长＋1位孩子）", "STACIA HOTEL家庭套餐；只含孩子课程", new[] { 2520m, 4095m, 5355m, 6300m }),
        ("家庭套餐STACIA校外三人家庭房（1位家长＋2位孩子）", "STACIA HOTEL家庭套餐；只含孩子课程", new[] { 3160m, 5135m, 6715m, 7900m }),
        ("家庭套餐STACIA校外四人家庭房（2位家长＋2位孩子）", "STACIA HOTEL家庭套餐；只含孩子课程", new[] { 3600m, 5850m, 7650m, 9000m }),
        ("家庭套餐STACIA校外四人家庭房（1位家长＋3位孩子）", "STACIA HOTEL家庭套餐；只含孩子课程", new[] { 4240m, 6890m, 9010m, 10600m }),
      };
      foreach (var (name, description, prices) in familyPackages)
      {
        for (var weeks = 1; weeks <= prices.Length; weeks++)
        {
          UpsertLesson(context, premium.Id, name, weeks, prices[weeks - 1], description, now, familyNote);
        }
      }
      UpsertLesson(context, premium.Id, "Walk-In监护人课程", 4, 700m, "家庭套餐外的监护人走读课程", now, "CELLA 2027家庭套餐价目表中的4周走读课程费，不含住宿和到校学杂费");
      UpsertLesson(context, premium.Id, "Walk-In青少年英语", 4, 1300m, "家庭套餐外的青少年英语走读课程", now, "CELLA 2027家庭套餐价目表中的4周走读课程费，不含住宿和到校学杂费");

      foreach (var schoolId in new[] { uni.Id, premium.Id })
      {
        UpsertFee(context, schoolId, "注册费", 150m, UsdCurrencyId, "每名学生一次性费用；转校、延期或续读是否再次收取需向学校确认", now);
        UpsertFee(context, schoolId, "暑期附加费", 40m, UsdCurrencyId, "2026/07/05–08/29按每名学生实际重叠学习周收取40美元/周；同一周课程与住宿只计一次；不参与优惠", now);
        UpsertFee(context, schoolId, "2027暑期附加费", 60m, UsdCurrencyId, "2027/07/04–08/28、2028/07/02–08/26按每名学生实际重叠学习周收取60美元/周；同一周课程与住宿只计一次；不参与优惠", now);
        UpsertFee(context, schoolId, "未成年人管理费", 25m, UsdCurrencyId, "每周25美元／人；15–17岁且无监护人陪同时收取", now);
        UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；有效期6个月，换校需要重新办理", now);
        UpsertFee(context, schoolId, "SSP电子卡", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
        UpsertFee(context, schoolId, "外国人身份证", 4000m, PhpCurrencyId, "停留超过59天（第9周起）时办理", now);
        UpsertFee(context, schoolId, "ARP加急费", 300m, PhpCurrencyId, "首次续签时与签证一起办理", now);
        UpsertFee(context, schoolId, "管理费", 1000m, PhpCurrencyId, "2027年起1,000比索／周，按住宿周数计算", now);
        UpsertFee(context, schoolId, "电费", 500m, PhpCurrencyId, "500比索／周；每周含15度电，超出另收25比索／度；STACIA校外宿舍2027年起1,000比索／周、不另收超额电费", now);
        UpsertFee(context, schoolId, "水费", 500m, PhpCurrencyId, "2027/01/01起500比索／周，此前300比索／周", now);
        UpsertFee(context, schoolId, "签证续签", 5140m, PhpCurrencyId, "30天签证：5–8周5,140、9–12周累计11,550、此后每4周再加4,440比索；59天签证：9–12周6,410、此后每4周再加4,440比索", now);
        UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "每套约2,000比索；按课程及学习进度实际购买", now);
        UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "一次性费用", now);
        UpsertFee(context, schoolId, "洗衣服务", 100m, PhpCurrencyId, "50比索／公斤、最少2公斤，最低100比索；按实际使用和学校现场标准结算，不计入当地费用合计", now);
        UpsertFee(context, schoolId, "宿务麦克坦机场接机", 1500m, PhpCurrencyId, "可选参考费用；周末1,500比索、工作日2,000比索；家庭最多4人同车周末3,000、工作日4,000比索", now);
        UpsertFee(context, schoolId, "房间押金", 5000m, PhpCurrencyId, "1–3周2,000比索，4–8周5,000比索，9–12周8,000比索，13周以上10,000比索；STACIA校外宿舍2027年起免押金；共住房间不自动按人数相乘", now);
        UpsertFee(context, schoolId, "淡季优惠", 100m, UsdCurrencyId, "2026/08/30–2027/01/02；指定房型每个完整4周减100美元，每名学生每4周只扣一次，不在课程和住宿重复扣减", now);
        UpsertFee(context, schoolId, "长期报名优惠", 50m, UsdCurrencyId, "活动期内8／12／16周分别额外减50／100／150美元；可与淡季优惠或Premium六人房活动价叠加", now);
        UpsertFee(context, schoolId, "2027淡季优惠", 25m, UsdCurrencyId, "2027/02/14–12/31入学；双人、三人、四人间每周减25美元；2027/05/30–08/28暑期周除外", now);
        UpsertFee(context, schoolId, "2027长期优惠", 100m, UsdCurrencyId, "2027年入学满12／16／20／24周分别减100／150／200／250美元；全年适用", now);
        UpsertFee(context, schoolId, "思达启航折扣", 0.9m, UsdCurrencyId, "学校优惠后，课程费、住宿费和家庭套餐再打9折；注册费（含家庭套餐内的500美元）、暑期附加费、未成年人管理费不打折", now);
        UpsertFee(context, schoolId, "6+2／9+3限时限额活动", 0m, UsdCurrencyId, "仅限首次报名新生及两个校区四人间；实际8／12周，课程和住宿按6／9周收费；当地费用按实际周数；只可与思达启航9折和圣诞优惠同享；须完成小红书与抖音分享义务，资格和名额需学校确认", now);
      }
      UpsertFee(context, premium.Id, "六人房活动价", 499m, UsdCurrencyId, "2026/08/30–2027/01/02为499美元／4周；可叠加长期报名优惠，不与淡季100美元优惠同用", now);
      UpsertFee(context, premium.Id, "2027六人间七五折", 0m, UsdCurrencyId, "2027/02/14–12/31入学并就读4／8／12周，六人间住宿周的课程费和住宿费七五折；暑期周除外，不与2027长期优惠同用", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedCpiPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == CpiSchoolId || x.Name == CpiSchoolName || x.Name == LegacyCpiSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CpiSchoolId,
          Name = CpiSchoolName,
          CreatedDate = new DateTime(2015, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = CpiSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2015, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string cpiLessonNote = "CPI 2026年4周课程费；课表为周一至周五每日安排；1/2/3周分别按4周价格的37.5%/65%/90%计算；课程费和住宿费享思达9折；2026/08/24-2027/01/01期间注册淡季优惠25美元/周；2026年12月就读期间额外优惠25美元/周，跨月不足一周待学校确认；2026/08/24-09/28入学可申请额外一节一对一，限20个名额先到先得，须确认名额；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "General English", 4);
      RemoveLesson(context, schoolId, "Intensive English", 4);
      RemoveLesson(context, schoolId, "Rapid 30", 4);
      RemoveLesson(context, schoolId, "Rapid 60", 4);
      RemoveLesson(context, schoolId, "TOEIC Regular", 4);
      RemoveLesson(context, schoolId, "IELTS Regular", 4);
      RemoveLesson(context, schoolId, "IELTS Guarantee", 4);
      RemoveLesson(context, schoolId, "Speaking Master", 4);
      RemoveLesson(context, schoolId, "Business English", 4);
      RemoveLesson(context, schoolId, "Junior Program", 4);
      RemoveLesson(context, schoolId, "Guardian Program", 4);

      UpsertLesson(context, schoolId, "ESL GENERAL（15岁以上）", 4, 900m, "4节一对一 + 2节小组课 + 1节小团体课；15岁以上", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "ESL INTENSIVE", 4, 1020m, "5节一对一 + 2节小组课 + 1节小团体课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEIC PREPARATORY", 4, 950m, "托业预备课程；4节一对一 + 2节小组课 + 1节小团体课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEFL PREPARATORY", 4, 950m, "托福预备课程；4节一对一 + 2节小组课 + 1节小团体课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "IELTS PREPARATORY", 4, 950m, "2节ESL一对一 + 2节雅思一对一 + 2节ESL团体课 + 1节雅思团体课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEIC GENERAL", 4, 1020m, "托业常规课程；4节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEFL GENERAL", 4, 1020m, "托福常规课程；4节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "IELTS GENERAL", 4, 1020m, "雅思常规课程；4节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEIC INTENSIVE", 4, 1070m, "托业强化课程；5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEFL INTENSIVE", 4, 1070m, "托福强化课程；5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "IELTS INTENSIVE", 4, 1070m, "雅思强化课程；5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "IELTS GUARANTEE", 4, 1120m, "5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEFL GUARANTEE", 4, 1120m, "5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "TOEIC GUARANTEE", 4, 1120m, "5节一对一 + 2节小组课 + 2节考试课程", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "JUNIOR（6-15岁）", 4, 1320m, "5节一对一 + 1节小组课 + 1节小团体课", now, cpiLessonNote + "；青少年课程说明：可将1节一对一转给家长，可部分周期转课");
      UpsertLesson(context, schoolId, "PARENTS", 4, 780m, "家长课程；2节一对一 + 1节小组课 + 1节小团体课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "ESP BRIDGE", 4, 950m, "2节ESL一对一 + 2节商务英语一对一 + 1节1:2课程 + 2节小组课", now, cpiLessonNote);
      UpsertLesson(context, schoolId, "ESP GENERAL", 4, 1020m, "4节一对一 + 1节1:2课程 + 2节小组课", now, cpiLessonNote);

      RemoveRoom(context, schoolId, "Superior 单人房", 4);
      RemoveRoom(context, schoolId, "Superior 双人房", 4);
      RemoveRoom(context, schoolId, "Superior 三人房", 4);
      RemoveRoom(context, schoolId, "Superior 四人房", 4);
      RemoveRoom(context, schoolId, "Superior 六人房", 4);
      RemoveRoom(context, schoolId, "Executive 单人房", 4);
      RemoveRoom(context, schoolId, "Executive 双人房", 4);
      RemoveRoom(context, schoolId, "Executive 三人房", 4);
      RemoveRoom(context, schoolId, "Family 双人房", 4);
      RemoveRoom(context, schoolId, "Family 三人房", 4);

      UpsertRoom(context, schoolId, "A栋单人间", 4, 1445m, "A栋单人房；隐私较高，热门档期需尽早确认", now);
      UpsertRoom(context, schoolId, "A栋双人间", 4, 960m, "A栋双人房；适合朋友同行或兼顾预算与舒适度", now);
      UpsertRoom(context, schoolId, "A栋三人间", 4, 840m, "A栋三人房；多人房中预算较平衡", now);
      UpsertRoom(context, schoolId, "A栋四人间（上下铺）", 4, 770m, "A栋四人上下铺；默认报价参考房型", now);
      UpsertRoom(context, schoolId, "B栋单人间", 4, 1595m, "B栋单人房；隐私较高，热门档期需尽早确认", now);
      UpsertRoom(context, schoolId, "B栋双人间A", 4, 1160m, "B栋双人房A", now);
      UpsertRoom(context, schoolId, "B栋双人间B", 4, 1110m, "B栋双人房B", now);
      UpsertRoom(context, schoolId, "B栋三人间", 4, 950m, "B栋三人房", now);
      UpsertRoom(context, schoolId, "B栋四人间（3张床）", 4, 890m, "家庭房型；3张床，空房需单独确认", now);
      UpsertRoom(context, schoolId, "B栋六人间", 4, 770m, "仅限女生；空房需单独确认", now);
      UpsertRoom(context, schoolId, "Premium单人间", 4, 1595m, "校外Premium公寓单人间；2026/08/31–2027/01/01、2027/03/01–07/02入住，限10间", now);
      UpsertRoom(context, schoolId, "Premium双人间", 4, 1160m, "校外Premium公寓双人间；2026/08/31–2027/01/01、2027/03/01–07/02入住，限10间", now);

      RemoveFee(context, schoolId, "旺季附加费");
      RemoveFee(context, schoolId, "SSP");
      RemoveFee(context, schoolId, "SSP E-card");
      RemoveFee(context, schoolId, "水电费");
      RemoveFee(context, schoolId, "设施维护费");
      RemoveFee(context, schoolId, "接机费");
      RemoveFee(context, schoolId, "保证金");
      RemoveFee(context, schoolId, "ACR I-card");

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；一次性报名注册费；思达9折仅适用于课程费和住宿费", now);
      UpsertFee(context, schoolId, "B区304套房（适合四人）", 5000m, PhpCurrencyId, "住宿特别房型；每晚 PHP 5,000，按实际入住晚数计算，不参与4周USD宿舍估算", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；移民局收取，按学习时长办理，续费及换校需重新办理", now);
      UpsertFee(context, schoolId, "SSP E-CARD", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I CARD 外国人身份证", 4500m, PhpCurrencyId, "到校支付费用；按持59天签证预估，学习超过8周计一次；持30天签证时可能约第4周首次续签时提前产生，以实际办理为准", now);
      UpsertFee(context, schoolId, "ARP外国人登记", 300m, PhpCurrencyId, "到校支付费用；按持59天签证预估，学习超过8周计一次；首次续签时办理，包含拍照及指纹录制", now);
      UpsertFee(context, schoolId, "管理费", 1000m, PhpCurrencyId, "到校支付费用；每4周计算，4周数量1；校内教学楼及其他设施维护费", now);
      UpsertFee(context, schoolId, "水费", 1500m, PhpCurrencyId, "到校支付费用；每4周计算，不足4周按4周计算", now);
      UpsertFee(context, schoolId, "电费", 2000m, PhpCurrencyId, "到校支付费用；每4周计算，4周数量1；超额按房型收取6-20比索/千瓦时", now);
      UpsertFee(context, schoolId, "签证续签", 5140m, PhpCurrencyId, "到校支付费用；按持59天签证预估，超出天数每30天计一次，12周按续签1次估算；持30天签证需更早续签，最终以实际签证、停留天数和收费为准", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "到校支付费用；按一次购买教材约用8周预估，不足8周按一次计，依个人学习进度和实际购买情况结算", now);
      UpsertFee(context, schoolId, "学生证", 350m, PhpCurrencyId, "到校支付费用；可自备白底证件照5×5cm", now);
      UpsertFee(context, schoolId, "宿务机场周日接机", 1000m, PhpCurrencyId, "可选；其他时间PHP1500/人", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "可退；无欠费或损坏时按学校规则退还", now);
      UpsertFee(context, schoolId, "洗衣服务", 200m, PhpCurrencyId, "可选；PHP200/5kg/次，按实际使用收费", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedBCebuPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == BCebuSchoolId || x.Name == BCebuSchoolName || x.Name == LegacyBCebuSchoolName || x.Name == "B'Cebu");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = BCebuSchoolId,
          Name = BCebuSchoolName,
          CreatedDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = BCebuSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string bCebuLessonNote = "B'Cebu 2026年4周课程费参考；1/2/3周分别按4周价格的40%/60%/80%计算；免注册费；长期优惠8/12/16/20/24周50/100/200/300/400美元，之后每满4周再减100美元；2026/2/16–6/29及8/17–12/28入学（周一）成人课程住宿85折、亲子9折，2027/2/15–6/21及8/23–12/27入学9折；2026年成人记者活动4周起25美元/周，在淡季前计算，毕业完成后退差价；思达启航再9折；2026/7/5–8/15及2027/6/27–8/21暑假每周加收40美元；最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "Speed ESL", 4, 900m, "4节一对一 + 2节小组课 + 2节晚课（选修）；适合初级到高级学生", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "Intensive ESL", 4, 1050m, "6节一对一 + 2节晚课（选修）；适合希望增加一对一课程的学生", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1000m, "4节一对一 + 2节团体课 + 1节选修早课 + 2节模拟测试（选修）", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "IELTS Sparta", 4, 1050m, "4节一对一 + 2节团体课 + 1节早课（强制）+ 2节模拟测试（强制）+ 自习；自习有老师，22:00结束", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "IELTS GUARANTEE", 4, 1150m, "4节一对一 + 2节团体课 + 1节选修早课 + 2节模拟测试（强制）；需雅思官方成绩，12周起报，模拟测试20:40结束", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "B'SPARTA", 4, 1050m, "5节一对一 + 2节小组课 + 3节强制晚课 + 2节强制自习；斯巴达模式", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "商务英语", 4, 1050m, "4节一对一 + 2节小组课 + 2节必修课", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "Junior ESL", 4, 1250m, "6节一对一；适合小学至初中学生，高中生可选其他课程但按Junior ESL收费", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "Lite ESL4", 4, 750m, "4节一对一；适合喜欢慢节奏学习方式的学生", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "Lite ESL2（40岁以上）", 4, 400m, "2节一对一；仅适用于40岁以上学生", now, bCebuLessonNote);
      UpsertLesson(context, schoolId, "幼儿园", 4, 950m, "08:30-12:20 / 13:30-17:00；适合4-6岁、还没上小学的孩子，须家长陪同", now, bCebuLessonNote);

      UpsertRoom(context, schoolId, "单人间外景（马克坦新城）", 4, 1400m, "50岁以上学生只能选择单人间", now);
      UpsertRoom(context, schoolId, "单人间内景（校内花园）", 4, 1350m, "50岁以上学生只能选择单人间", now);
      UpsertRoom(context, schoolId, "双人间", 4, 950m, "标准双人房", now);
      UpsertRoom(context, schoolId, "双人间+客厅", 4, 1250m, "旺季仅限家庭；已婚夫妻、兄弟姐妹、朋友同时报名且同一学习市场，不接受个人入住", now);
      UpsertRoom(context, schoolId, "双人间+客厅（加床亲子3人）", 4, 1000m, "亲子3人入住；旺季仅限家庭，同一学习市场，不接受个人入住；亲子预付订金500美元/人，为学费预付款，不重复收费", now);
      UpsertRoom(context, schoolId, "2+1宿舍（上下铺）", 4, 900m, "只限女生，仅在淡季开放", now);
      UpsertRoom(context, schoolId, "三人间（上下铺）", 4, 750m, "上下铺多人房；周六下午4点后可免费入住", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "一次性费用，老学员返校免费；通过思达启航报名免收", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；移民局收取，续费或换校需重新办理", now);
      UpsertFee(context, schoolId, "SSP E-CARD", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I CARD", 4000m, PhpCurrencyId, "移民局收取，学校统一办理；在菲律宾停留超过59天（约第9周起）须办理", now);
      UpsertFee(context, schoolId, "维护管理费", 2000m, PhpCurrencyId, "到校支付费用；每4周计算", now);
      UpsertFee(context, schoolId, "水电费", 4000m, PhpCurrencyId, "到校支付费用；每4周计算", now);
      UpsertFee(context, schoolId, "签证续签", 5130m, PhpCurrencyId, "每次续签预估5,130比索、有效期30天；按所持30天或59天初始签证及实际停留天数计算，学校统一办理，如遇上课时间不额外补课，以实际收费为准", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "到校支付费用；每4周参考，按课程和实际购买教材调整", now);
      UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "宿务机场团体接机", 1000m, PhpCurrencyId, "团体接机1,000比索，工作日1,500比索；可自行打车", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "1–4周3,000比索，5–24周5,000比索；只收一次，无损坏及额外扣费时毕业可退；超过24周暂按5,000比索预估，需学校确认", now);

      UpsertFee(context, schoolId, "未成年单独在校管理费（15岁以下）", 100m, UsdCurrencyId, "无家长陪同；每周100美元，不打折，含毕业机场接送；旺季不单独接收15岁以下学生，独自入学年龄资格需确认", now);
      UpsertFee(context, schoolId, "未成年单独在校管理费（15–未满18岁）", 50m, UsdCurrencyId, "无家长陪同；每周50美元，不打折，含毕业机场接送", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "2026/7/5–8/15及2027/6/27–8/21就读期间，每周40美元；不参与折扣", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedCpilsPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == CpilsSchoolId || x.Name == CpilsSchoolName || x.Name == LegacyCpilsSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = CpilsSchoolId,
          Name = CpilsSchoolName,
          CreatedDate = new DateTime(2001, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = CpilsSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2001, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      // CPILS 2027 baseline; generated by scripts/sync-cpils-seed.cjs.
      // Dates and grandfathered 2026 prices live in the versioned employee document.
      const string cpilsLessonNote = "CPILS 2027年价格；2026/09/29起报名且2027年开课适用，旧报名价格按官网日期政策确认";
      UpsertLesson(context, schoolId, "General ESL", 1, 403m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 选修课；想全面提升听说读写、晚上想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL", 2, 638m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 选修课；想全面提升听说读写、晚上想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL", 3, 834m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 选修课；想全面提升听说读写、晚上想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL", 4, 982m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 选修课；想全面提升听说读写、晚上想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Light", 1, 287m, "4节1:1 + 1节团体课；只想轻松学、下午想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Light", 2, 455m, "4节1:1 + 1节团体课；只想轻松学、下午想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Light", 3, 595m, "4节1:1 + 1节团体课；只想轻松学、下午想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Light", 4, 700m, "4节1:1 + 1节团体课；只想轻松学、下午想自由安排的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Plus", 1, 403m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 选修课；想多上一对一的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Plus", 2, 638m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 选修课；想多上一对一的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Plus", 3, 834m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 选修课；想多上一对一的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "General ESL Plus", 4, 982m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 选修课；想多上一对一的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Premier Sparta", 1, 448m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 2堂强制自修 + 选修课；自律较弱、需要学校管住节奏的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Premier Sparta", 2, 710m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 2堂强制自修 + 选修课；自律较弱、需要学校管住节奏的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Premier Sparta", 3, 928m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 2堂强制自修 + 选修课；自律较弱、需要学校管住节奏的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Premier Sparta", 4, 1092m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 2堂强制自修 + 选修课；自律较弱、需要学校管住节奏的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Course", 1, 448m, "4堂1:1 + 2堂1:4 + 2堂大团体 + 3堂强制自修 + 选修课；准备托业考试的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Course", 2, 710m, "4堂1:1 + 2堂1:4 + 2堂大团体 + 3堂强制自修 + 选修课；准备托业考试的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Course", 3, 928m, "4堂1:1 + 2堂1:4 + 2堂大团体 + 3堂强制自修 + 选修课；准备托业考试的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Course", 4, 1092m, "4堂1:1 + 2堂1:4 + 2堂大团体 + 3堂强制自修 + 选修课；准备托业考试的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Guarantee", 12, 3566m, "4堂1:1 + 2堂1:4 + 2堂大团体 + 3堂强制自修 + 选修课；入学托业400分以上、想12周保分的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Pre-IELTS Course", 4, 1152m, "5堂1:1 + 4堂大团体 + 3堂强制自修；雅思基础较弱（约1.0–2.5分）、想先打好基础的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "IELTS Course", 4, 1152m, "4堂1:1 + 5堂大团体 + 3堂强制自修；准备雅思、入学约3.0分以上的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee 8 Weeks", 8, 2750m, "4堂1:1 + 5堂大团体 + 3堂强制自修；入学雅思4.0–5.0分、想8周保分的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee 12 Weeks", 12, 3569m, "4堂1:1 + 5堂大团体 + 3堂强制自修；入学雅思5.5–6.5分、想冲6.5–7.5分的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEFL Course", 1, 448m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 2堂大团体 + 3堂强制自修；准备托福、已有中级水平的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEFL Course", 2, 710m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 2堂大团体 + 3堂强制自修；准备托福、已有中级水平的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEFL Course", 3, 928m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 2堂大团体 + 3堂强制自修；准备托福、已有中级水平的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TOEFL Course", 4, 1092m, "3堂1:1 + 2堂1:4 + 2堂1:12 + 2堂大团体 + 3堂强制自修；准备托福、已有中级水平的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Business English", 4, 1092m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 2堂大团体；工作中需要英语汇报和沟通的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "Power Speaking and Modern Communication", 4, 1092m, "4堂1:1 + 3堂1:4 + 1堂1:12 + 2堂大团体 + 2堂强制自修；想练演讲、提升表达自信的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "ESL Premium", 1, 448m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 3堂选修课；想多上课、但不想被强制晚自习的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "ESL Premium", 2, 710m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 3堂选修课；想多上课、但不想被强制晚自习的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "ESL Premium", 3, 928m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 3堂选修课；想多上课、但不想被强制晚自习的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "ESL Premium", 4, 1092m, "5堂1:1 + 2堂1:4 + 2堂1:12 + 3堂选修课；想多上课、但不想被强制晚自习的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "TESOL", 4, 1092m, "4堂1:1（含3堂TESOL理论）+ 2堂1:4 + 1堂1:12 + 2堂大团体；以后想教英语的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "医学英语", 4, 1092m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 1堂1:15听力 + 1堂大团体；医护相关专业或工作的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "酒店与服务业", 4, 1092m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 2堂大团体；想从事酒店和服务业的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "咖啡师与饮品", 4, 1092m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 1堂1:15商务新闻 + 1堂大团体；想学咖啡和饮品行业英语的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "打工度假", 4, 1092m, "4堂1:1 + 2堂1:4 + 1堂1:12 + 2堂大团体；准备去打工度假的学生", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "实习", 4, 105m, "课程安排与入学要求请向顾问确认。", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（家长）", 1, 403m, "4堂1:1 + 2堂1:4 + 1堂1:12，每天7小时；陪孩子一起学习、自己也想认真学的家长", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（家长）", 2, 638m, "4堂1:1 + 2堂1:4 + 1堂1:12，每天7小时；陪孩子一起学习、自己也想认真学的家长", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（家长）", 3, 834m, "4堂1:1 + 2堂1:4 + 1堂1:12，每天7小时；陪孩子一起学习、自己也想认真学的家长", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（家长）", 4, 982m, "4堂1:1 + 2堂1:4 + 1堂1:12，每天7小时；陪孩子一起学习、自己也想认真学的家长", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（孩子）", 1, 491m, "7堂1:1，不设团体课（淡季）；9岁及以上、和家长同行的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（孩子）", 2, 778m, "7堂1:1，不设团体课（淡季）；9岁及以上、和家长同行的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（孩子）", 3, 1017m, "7堂1:1，不设团体课（淡季）；9岁及以上、和家长同行的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子强化课程（孩子）", 4, 1197m, "7堂1:1，不设团体课（淡季）；9岁及以上、和家长同行的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子基础课程", 1, 287m, "3堂1:1 + 1堂1:4 + 1堂1:12，每天5小时；想轻松一起学的家长和9岁及以上的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子基础课程", 2, 455m, "3堂1:1 + 1堂1:4 + 1堂1:12，每天5小时；想轻松一起学的家长和9岁及以上的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子基础课程", 3, 595m, "3堂1:1 + 1堂1:4 + 1堂1:12，每天5小时；想轻松一起学的家长和9岁及以上的孩子", now, cpilsLessonNote);
      UpsertLesson(context, schoolId, "亲子基础课程", 4, 700m, "3堂1:1 + 1堂1:4 + 1堂1:12，每天5小时；想轻松一起学的家长和9岁及以上的孩子", now, cpilsLessonNote);
      UpsertRoom(context, schoolId, "单人房", 1, 428m, "隐私最好，热门档期需早确认。", now);
      UpsertRoom(context, schoolId, "单人房", 2, 679m, "隐私最好，热门档期需早确认。", now);
      UpsertRoom(context, schoolId, "单人房", 3, 888m, "隐私最好，热门档期需早确认。", now);
      UpsertRoom(context, schoolId, "单人房", 4, 1045m, "隐私最好，热门档期需早确认。", now);
      UpsertRoom(context, schoolId, "双人房", 1, 362m, "适合朋友同行或兼顾预算与舒适度。", now);
      UpsertRoom(context, schoolId, "双人房", 2, 573m, "适合朋友同行或兼顾预算与舒适度。", now);
      UpsertRoom(context, schoolId, "双人房", 3, 750m, "适合朋友同行或兼顾预算与舒适度。", now);
      UpsertRoom(context, schoolId, "双人房", 4, 882m, "适合朋友同行或兼顾预算与舒适度。", now);
      UpsertRoom(context, schoolId, "三人房", 1, 334m, "多人房中预算较平衡。", now);
      UpsertRoom(context, schoolId, "三人房", 2, 529m, "多人房中预算较平衡。", now);
      UpsertRoom(context, schoolId, "三人房", 3, 692m, "多人房中预算较平衡。", now);
      UpsertRoom(context, schoolId, "三人房", 4, 814m, "多人房中预算较平衡。", now);
      UpsertRoom(context, schoolId, "四人房", 2, 478m, "经济型校内住宿；一周短住未列价格。", now);
      UpsertRoom(context, schoolId, "四人房", 3, 625m, "经济型校内住宿；一周短住未列价格。", now);
      UpsertRoom(context, schoolId, "四人房", 4, 735m, "经济型校内住宿；一周短住未列价格。", now);
      UpsertRoom(context, schoolId, "无对外窗单人房", 1, 428m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗单人房", 2, 679m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗单人房", 3, 888m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗单人房", 4, 1045m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗双人房", 1, 362m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗双人房", 2, 573m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗双人房", 3, 750m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "无对外窗双人房", 4, 882m, "窗户面向走廊，无对外窗；按所选日期确认空房及优惠。", now);
      UpsertRoom(context, schoolId, "高级单人房", 1, 467m, "高级房型，隐私和住宿规格更高。", now);
      UpsertRoom(context, schoolId, "高级单人房", 2, 741m, "高级房型，隐私和住宿规格更高。", now);
      UpsertRoom(context, schoolId, "高级单人房", 3, 968m, "高级房型，隐私和住宿规格更高。", now);
      UpsertRoom(context, schoolId, "高级单人房", 4, 1139m, "高级房型，隐私和住宿规格更高。", now);
      UpsertRoom(context, schoolId, "高级双人房", 1, 392m, "适合重视住宿舒适度的学生。", now);
      UpsertRoom(context, schoolId, "高级双人房", 2, 621m, "适合重视住宿舒适度的学生。", now);
      UpsertRoom(context, schoolId, "高级双人房", 3, 812m, "适合重视住宿舒适度的学生。", now);
      UpsertRoom(context, schoolId, "高级双人房", 4, 956m, "适合重视住宿舒适度的学生。", now);
      UpsertRoom(context, schoolId, "高级三人房", 1, 366m, "兼顾预算与住宿规格。", now);
      UpsertRoom(context, schoolId, "高级三人房", 2, 580m, "兼顾预算与住宿规格。", now);
      UpsertRoom(context, schoolId, "高级三人房", 3, 759m, "兼顾预算与住宿规格。", now);
      UpsertRoom(context, schoolId, "高级三人房", 4, 893m, "兼顾预算与住宿规格。", now);
      UpsertRoom(context, schoolId, "高级四人房", 2, 532m, "高级多人房中预算压力较低。", now);
      UpsertRoom(context, schoolId, "高级四人房", 3, 696m, "高级多人房中预算压力较低。", now);
      UpsertRoom(context, schoolId, "高级四人房", 4, 819m, "高级多人房中预算压力较低。", now);
      UpsertFee(context, schoolId, "注册费", 125m, UsdCurrencyId, "一次性报名注册费；老学员返校免收", now);
      UpsertFee(context, schoolId, "旺季附加费", 60m, UsdCurrencyId, "2027/07/04–08/28学习周按CALA联合通知收取60美元/周", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "入学时办理；学习超过24周须重新办理，再交一次。", now);
      UpsertFee(context, schoolId, "SSP I-CARD", 4000m, PhpCurrencyId, "入学时与SSP同时办理，只收一次。", now);
      UpsertFee(context, schoolId, "ACR-I CARD 外国人身份证", 4000m, PhpCurrencyId, "第一次续签时办理（30天签证第5周起，59天签证第9周起），学校统一带队到移民局。", now);
      UpsertFee(context, schoolId, "ARP外国人登记", 200m, PhpCurrencyId, "2027年ARP参考200比索；首次续签或长期签证按学校要求办理。", now);
      UpsertFee(context, schoolId, "管理费", 600m, PhpCurrencyId, "2027/01/01起每周600比索；跨年住宿按生效日期分段预估。", now);
      UpsertFee(context, schoolId, "水费", 800m, PhpCurrencyId, "每4周800比索。", now);
      UpsertFee(context, schoolId, "电费", 2000m, PhpCurrencyId, "电费按22比索／千瓦时实际用量结算；当前暂按每4周2,000比索准备。", now);
      UpsertFee(context, schoolId, "续签费用", 5130m, PhpCurrencyId, "2027年续签：30天签证首次5,130比索，第二次6,400比索，之后每次4,440比索；59天签证首次续签按第二次计。最终以移民局收费为准。", now);
      UpsertFee(context, schoolId, "书本教材费", 2500m, PhpCurrencyId, "学校教材参考1,500–2,500比索，按实际购买结算；当前暂按每4周2,500比索准备。", now);
      UpsertFee(context, schoolId, "ID照片", 100m, PhpCurrencyId, "2027年价目表列为ID照片，一次100比索。", now);
      UpsertFee(context, schoolId, "宿务麦克坦机场团体接机", 1200m, PhpCurrencyId, "2027年接机参考1,200比索；学校团体接机及同行收费单位须确认。", now);
      UpsertFee(context, schoolId, "宿舍押金", 2000m, PhpCurrencyId, "每人收取；无损坏及无欠费时可退。", now);
      UpsertFee(context, schoolId, "ID-Load预存", 1000m, PhpCurrencyId, "2027年价目表列为ID-Load预存1,000比索；用途及退还条件须由学校确认。", now);
      UpsertFee(context, schoolId, "CRTV（超过24周）", 1400m, PhpCurrencyId, "学习超过24周时交一次。", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedFellaPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == FellaSchoolId || x.Name == FellaSchoolName || x.Name == LegacyFellaSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = FellaSchoolId,
          Name = FellaSchoolName,
          CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = FellaSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string fellaLessonNote = "English Fella 2026资料的4周课程价格；4周以上按比例计算，仅开放4/8/12/16/20/24周；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "Guardian / GEC", 4);
      RemoveLesson(context, schoolId, "PIC-4", 4);
      RemoveLesson(context, schoolId, "PIC-5", 4);
      RemoveLesson(context, schoolId, "PIC-6", 4);
      RemoveLesson(context, schoolId, "IELTS / PIRC", 4);
      RemoveLesson(context, schoolId, "TOEIC / ESL+TOEIC", 4);
      RemoveLesson(context, schoolId, "TOEFL", 4);
      RemoveLesson(context, schoolId, "Business English", 4);
      RemoveLesson(context, schoolId, "Junior / JEC", 4);
      RemoveLesson(context, schoolId, "Silver Speaking Course", 4);

      UpsertLesson(context, schoolId, "PIC-4 一般英语课程", 4, 950m, "第一、第二校区；一对一4节＋四人课2节＋八人课1节＋选修课（自由参加）；自律型/半斯巴达可参加EOC挑战", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIC-5 一般英语课程", 4, 1000m, "第一、第二校区；一对一5节＋四人课1节＋八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIC-6 Power Speaking", 4, 1050m, "第一、第二校区；一对一6节＋八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "TOEIC ESL 托业入门班", 4, 1050m, "第一、第二校区；托业一对一2节＋ESL一对一2节＋ESL四人课2节＋ESL八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "TOEIC 托业实战班", 4, 1050m, "第一、第二校区；一对一4节＋四人课2节＋ESL八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "TOEIC 托业保证班", 4, 1100m, "仅第一校区；一对一4节＋四人课2节＋ESL八人课1节＋强制晚自习及词汇测试", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIFT-E 雅思实战班", 4, 1050m, "第一、第二校区；ESL一对一4节＋雅思四人课2节＋ESL八人课1节＋选修课（自由参加）；入学参考1–2分", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIFT 雅思实战班", 4, 1050m, "第一、第二校区；一对一4节＋四人课2节＋八人课1节＋选修课（自由参加）；入学参考2.5分以上", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIRC 雅思培训班", 4, 1100m, "第一、第二校区；一对一5节＋四人课2节＋选修课（自由参加）；入学参考2.5分以上", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PIGI 雅思保证班", 4, 1100m, "仅第一校区；一对一4节＋四人课2节＋八人课1节＋强制晚自习及词汇测试", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PPT 托福入门班", 4, 1050m, "第一、第二校区；托福一对一2节＋ESL一对一2节＋ESL四人课2节＋ESL八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "PTFT 托福实战班", 4, 1050m, "第一、第二校区；托福一对一4节＋ESL四人课2节＋ESL八人课1节＋选修课（自由参加）", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "SSC 乐龄会话课", 4, 1100m, "第二校区自律型；一对一6节 + 选修课", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "P-JEC 儿童课程", 4, 1100m, "第二校区；5–6岁，一对一4节 + 选修课", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "JEC 儿童课程", 4, 1100m, "第二校区；7–15岁，一对一4节 + 四人团体2节 + 选修课", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "GEC 家长课程", 4, 800m, "第二校区；一对一3节 + 选修课", now, fellaLessonNote);
      UpsertLesson(context, schoolId, "EBC 商业英文课程", 4, 1050m, "第二校区；一对一5节 + 四人团体2节 + 选修课", now, fellaLessonNote);

      RemoveRoom(context, schoolId, "三人房", 4);
      RemoveRoom(context, schoolId, "双人房", 4);
      RemoveRoom(context, schoolId, "标准单人房", 4);
      RemoveRoom(context, schoolId, "豪华单人房", 4);

      UpsertRoom(context, schoolId, "Premium 1P 单人间", 4, 1200m, "第一、第二校区均可选择；空房需确认", now);
      UpsertRoom(context, schoolId, "1A 单人间", 4, 1000m, "第一、第二校区均可选择；空房需确认", now);
      UpsertRoom(context, schoolId, "1B’ 单人间", 4, 950m, "第一、第二校区均可选择；空房需确认", now);
      UpsertRoom(context, schoolId, "2A 双人间", 4, 850m, "第一、第二校区均可选择；空房需确认", now);
      UpsertRoom(context, schoolId, "3A 三人间", 4, 750m, "第一、第二校区均可选择；空房需确认", now);

      foreach (var obsoleteFee in new[] { "旺季附加费", "SSP", "SSP E-card", "水电费", "空调费", "教材费", "宿舍押金", "接机费", "ACR I-card", "签证延签", "监管费" })
      {
        RemoveFee(context, schoolId, obsoleteFee);
      }

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "每名新生一次性100美元；老生返校免收", now);
      UpsertFee(context, schoolId, "未成年学生单独到校服务费", 25m, UsdCurrencyId, "18岁以下由用户勾选，按每个课程周25美元计算", now);
      UpsertFee(context, schoolId, "7月报名优惠", 50m, UsdCurrencyId, "报名日2026/07/01–07/31；亲子课程除外；4/8/12/16/20/24周减50/100/150/200/250/300美元", now);
      UpsertFee(context, schoolId, "思达启航95折", 0.95m, UsdCurrencyId, "亲子课程除外；先扣报名优惠，再对剩余课程费和住宿费计算95折", now);
      UpsertFee(context, schoolId, "圣诞优惠", 100m, UsdCurrencyId, "就读覆盖2026/12/21–12/27或2026/12/28–2027/01/03，每个指定周减100美元，最多200美元，可叠加", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "入学时支付；移民局收取，按报名学习时长办理；续费及换校需要重新办理", now);
      UpsertFee(context, schoolId, "SSP E-CARD", 4100m, PhpCurrencyId, "移民局收取，入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR I-CARD 外国人身份证", 4100m, PhpCurrencyId, "第一次续签时办理；30天签证学习4周及以上、59天签证学习8周及以上需要", now);
      UpsertFee(context, schoolId, "ARP外国人登记", 300m, PhpCurrencyId, "跟随第一次续签办理；学校统一带队拍摄照片及指纹录制", now);
      UpsertFee(context, schoolId, "管理费", 500m, PhpCurrencyId, "第一周1,000比索，以后每周500比索；4周合计2,500比索", now);
      UpsertFee(context, schoolId, "首次签证续签", 6440m, PhpCurrencyId, "首次续签增加30天；实际以移民局及学校收取为准", now);
      UpsertFee(context, schoolId, "第2次及以后签证续签（待确认）", 0m, PhpCurrencyId, "附件未提供金额；报价不自行估价，需向移民局或学校确认", now);
      UpsertFee(context, schoolId, "教材费", 2500m, PhpCurrencyId, "每开始8个课程周预估2,500比索；教材不同，以实际购买为准", now);
      UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "每名学生一次", now);
      UpsertFee(context, schoolId, "房间押金", 3000m, PhpCurrencyId, "12周以下3,000比索，12周及以上4,000比索；可退，不计入学杂费合计", now);
      UpsertFee(context, schoolId, "周日宿务机场接机", 1000m, PhpCurrencyId, "每人可选；也可自行打车；不计入学杂费合计", now);
      UpsertFee(context, schoolId, "其他时间宿务机场接机", 1500m, PhpCurrencyId, "每次每人可选；不计入学杂费合计", now);
      UpsertFee(context, schoolId, "挂锁押金", 100m, PhpCurrencyId, "无损坏及丢失可退；不计入学杂费合计", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedPhilinterPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == PhilinterSchoolId || x.Name == PhilinterSchoolName || x.Name == LegacyPhilinterSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = PhilinterSchoolId,
          Name = PhilinterSchoolName,
          CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = PhilinterSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string philinterLessonNote = "Philinter 2026年4周课程费参考；1/2/3周分别按4周课程费和住宿费的45%/65%/85%计算；课程费和住宿费思达9折；2026/08/16-12/25期间完整连续课程周、指定房型且非IELTS/TOEIC保证班时每满8周减300美元；成人课程按当年度满18岁判断；Junior仅12至17岁且与年满18岁监护人同房；亲子预付定金500美元/人，属于学费预付款；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "TOEFL", 4);
      RemoveLesson(context, schoolId, "Focused Industry", 4);
      RemoveLesson(context, schoolId, "Primary English", 4);
      RemoveLesson(context, schoolId, "Primary English（7–11岁）", 4);
      RemoveLesson(context, schoolId, "TOEIC Guarantee 12 Weeks", 4);
      RemoveLesson(context, schoolId, "Junior ESL", 4);
      RemoveLesson(context, schoolId, "Junior IELTS", 4);

      UpsertLesson(context, schoolId, "Light ESL", 4, 790m, "2节一对一 + 2节小团体 + 2节大团体选修 + 选修活动", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "General ESL", 4, 900m, "3节一对一 + 1节小团体 + 2节小团体 + 2节大团体选修 + 选修活动", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Intensive ESL", 4, 1030m, "4节一对一 + 1节小团体 + 2节精品团体 + 1节大团体 + 2节夜间辅导选修 + 选修活动；斯巴达管理，周一至周四强制自习，老师监督", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Intensive Power Speaking", 4, 1170m, "4节一对一 + 2节小团体 + 2节精品小团体 + 2节夜间自习选修 + 选修活动；雅思2分起，每周口语测试", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "IELTS Intensive", 4, 1200m, "4节一对一 + 4节小团体 + 2节强制夜间辅导 + 每周六上午模考；雅思3分起，周一至周四强制自习，老师监督", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee 8 Weeks", 4, 1580m, "4节一对一 + 4节小团体 + 2节强制夜间辅导 + 每周六上午模考；8周保证班；周一至周四强制自习，老师监督；目标4→5.5、5.5→6.5、6.5→7分", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee 12 Weeks", 4, 1420m, "4节一对一 + 4节小团体 + 2节强制夜间辅导 + 每周六上午模考；12周保证班；周一至周四强制自习，老师监督；目标4→5.5、5.5→6.5、6.5→7分", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Regular", 4, 1100m, "4节一对一 + 2节小团体 + 2节大团体 + 选修活动 + 每周五模考；托业250–340分起，最多3节托业课可改为商务课", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Focus Industry（可定制）", 4, 1280m, "3节一对一 + 2节小团体 + 2节精品小团体 + 1节大团体选修 + 选修活动", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Basic Business", 4, 1150m, "3节一对一 + 2节小团体 + 2节精品小团体 + 1节大团体选修 + 选修活动；雅思3分起", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Advanced Business", 4, 1200m, "3节一对一 + 2节小团体 + 2节精品小团体 + 1节大团体选修 + 选修活动；雅思3.5–4分起；商务演讲，每周模拟商务写作和口语", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Junior ESL（12–17岁）", 4, 1340m, "3节一对一 + 2节小团体 + 2节选修自习课；放学后2小时主题或任务学习（课堂、自学、讨论等），周一至周四必修", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Junior IELTS（12–17岁）", 4, 1490m, "4节一对一 + 4节小团体 + 2节雅思强制自习 + 每周六上午模考；雅思3分起；放学后2小时主题或任务学习，周一至周四必修", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Speaking", 4, 1400m, "8节口语团体课 + 2节晚课 + 2节选修课；最长8周", now, philinterLessonNote);
      UpsertLesson(context, schoolId, "Junior Speaking", 4, 1400m, "7节口语团体课 + 2节晚课 + 2节选修课；最长8周", now, philinterLessonNote);

      UpsertRoom(context, schoolId, "校内三人房", 4, 810m, "上下铺三人房；按每人床位计费；寒假至少注册6周，暑假高峰至少8周；短周数须学校确认", now);
      UpsertRoom(context, schoolId, "校内双人房", 4, 970m, "适合朋友同行或希望兼顾预算与舒适度", now);
      UpsertRoom(context, schoolId, "校内单人房", 4, 1400m, "隐私最好，预算较高，热门档期需早确认", now);
      UpsertRoom(context, schoolId, "校外公寓单人房", 4, 1690m, "Azon Condo单人房；接送、门禁和空房需顾问确认", now);
      UpsertRoom(context, schoolId, "校外公寓双人房", 4, 1100m, "Azon Condo双人房；适合重视生活品质的成人或家庭", now);
      UpsertRoom(context, schoolId, "校外公寓三人房", 4, 890m, "Azon Condo三人房；接送、门禁和空房需顾问确认", now);

      UpsertFee(context, schoolId, "注册费", 120m, UsdCurrencyId, "每人固定120美元，一次性收取", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "2026/07/05–08/29按每名学生实际重叠学习周计收40美元；同一周课程与住宿只计一次；不参与优惠", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/07/04–08/28按每名学生实际重叠学习周计收60美元；同一周课程与住宿只计一次；不参与任何优惠", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "特别学习许可；按报名学习时长办理，续费及换校需重新办理", now);
      UpsertFee(context, schoolId, "SSP E-card", 4500m, PhpCurrencyId, "入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "接机费", 1200m, PhpCurrencyId, "到校支付费用；周末接机参考，平日接机通常更高", now);
      UpsertFee(context, schoolId, "平日接机费", 1500m, PhpCurrencyId, "到校支付费用；平日抵达参考，以学校安排为准", now);
      RemoveFee(context, schoolId, "水电费");
      UpsertFee(context, schoolId, "电费", 2800m, PhpCurrencyId, "每4周；含公共用电及房间基础用电16kW/周，超出按比索25/kW/人收取", now);
      UpsertFee(context, schoolId, "水费", 1000m, PhpCurrencyId, "每4周收取", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "每套预估2000比索；按课程实际购买，学完需购买新教材", now);
      UpsertFee(context, schoolId, "管理费", 2200m, PhpCurrencyId, "每4周收取", now);
      UpsertFee(context, schoolId, "宿舍押金", 2000m, PhpCurrencyId, "1-2周比索2000；3-7周比索3000；8-11周比索4000；12-24周比索5000；退房检查后可退", now);
      UpsertFee(context, schoolId, "学生证", 400m, PhpCurrencyId, "一次性费用", now);
      UpsertFee(context, schoolId, "额外住宿", 3000m, PhpCurrencyId, "到校支付费用；每晚 比索 3,000，按实际额外入住晚数计算", now);
      UpsertFee(context, schoolId, "ACR I-card", 4000m, PhpCurrencyId, "到校支付费用；长期学习或延签时通常需要", now);
      UpsertFee(context, schoolId, "签证延签", 6920m, PhpCurrencyId, "按初始59天或30天旅游签估算延长次数，每次30天；暂按首续6920比索估算，各次实际费用须学校确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedPinesPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == PinesSchoolId || x.Name == PinesSchoolName || x.Name == LegacyPinesSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = PinesSchoolId,
          Name = PinesSchoolName,
          CreatedDate = new DateTime(2001, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = PinesSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2001, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string pinesLessonNote = "PINES 2026年4周USD课程费；2周按4周课程费和住宿费的65%计算，3周按85%计算，4周以上按实际周数等比例计算；主校区课程可另选EB PRO，另付PHP 5,000/4周；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "IELTS Regular", 4);
      RemoveLesson(context, schoolId, "IELTS Speaking & Writing Intensive", 4);
      RemoveLesson(context, schoolId, "IELTS Guarantee 8 Weeks", 4);
      RemoveLesson(context, schoolId, "IELTS Guarantee 12 Weeks", 4);
      RemoveLesson(context, schoolId, "Parents Course", 4);
      RemoveLesson(context, schoolId, "Junior Family Course", 4);

      UpsertLesson(context, schoolId, "Light ESL 4", 4, 850m, "主校区；4节一对一", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Power Speaking", 4, 930m, "主校区；4节一对一 + 4节小组课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Intensive ESL", 4, 1020m, "主校区；5节一对一 + 2节小组课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Power ESL 5", 4, 980m, "主校区；5节一对一", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Power ESL 7", 4, 1220m, "主校区；7节一对一", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "TOEIC / TOEIC Speaking", 4, 980m, "主校区；4节一对一 + 4节小组课 + 选修课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Business English Practical", 4, 1080m, "主校区；初中级，4节一对一 + 3节小组课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Business English Executive", 4, 1080m, "主校区；中高级，5节一对一", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Family Junior 家长课程", 4, 750m, "主校区；3节一对一 + 2节选修课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Family Junior 青少年课程", 4, 1500m, "主校区；5节一对一 + 2节小组课 + 2节选修课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "Pre-IELTS", 4, 1050m, "雅思校区；4节一对一 + 4节小组课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1100m, "雅思校区；4节一对一 + 3节小组课", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS Intensive", 4, 1200m, "雅思校区；6节一对一", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS 保证班8周（5.5/6.0）", 4, 1450m, "雅思校区；5节一对一 + 2节小组课；8周起报", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS 保证班8周（6.5/7.0）", 4, 1450m, "雅思校区；6节一对一；8周起报", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS 保证班12周（5.5/6.0）", 4, 1350m, "雅思校区；5节一对一 + 2节小组课；12周起报", now, pinesLessonNote);
      UpsertLesson(context, schoolId, "IELTS 保证班12周（6.5/7.0）", 4, 1350m, "雅思校区；6节一对一；12周起报", now, pinesLessonNote);

      RemoveRoom(context, schoolId, "六人房", 4);
      RemoveRoom(context, schoolId, "5B Solo", 4);
      RemoveRoom(context, schoolId, "四人房", 4);
      RemoveRoom(context, schoolId, "双人房B", 4);
      RemoveRoom(context, schoolId, "双人房A", 4);
      RemoveRoom(context, schoolId, "单人房C", 4);
      RemoveRoom(context, schoolId, "单人房B", 4);
      RemoveRoom(context, schoolId, "单人房A", 4);
      RemoveRoom(context, schoolId, "雅思校区三人房", 4);
      RemoveRoom(context, schoolId, "雅思校区双人房", 4);

      UpsertRoom(context, schoolId, "主校区六人房（上下床）", 4, 570m, "主校区预算房型", now);
      UpsertRoom(context, schoolId, "主校区5B Solo", 4, 650m, "舒适多人房，需确认空房", now);
      UpsertRoom(context, schoolId, "主校区四人房（上下床）", 4, 700m, "主校区多人房", now);
      UpsertRoom(context, schoolId, "主校区双人房B", 4, 840m, "主校区双人房", now);
      UpsertRoom(context, schoolId, "主校区双人房A", 4, 870m, "主校区双人房", now);
      UpsertRoom(context, schoolId, "主校区单人房C", 4, 970m, "主校区单人房入门选择", now);
      UpsertRoom(context, schoolId, "主校区单人房B", 4, 1150m, "套间房型；两房共用客厅，B房内有独立卫生间", now);
      UpsertRoom(context, schoolId, "主校区单人房A", 4, 1250m, "主校区标准单人房", now);
      UpsertRoom(context, schoolId, "主校区亲子2–3人房", 4, 780m, "双人间／加床；价格按每位学生计算", now);
      UpsertRoom(context, schoolId, "雅思校区六人房（上下床）", 4, 570m, "主校区预算房型", now);
      UpsertRoom(context, schoolId, "雅思校区5B Solo", 4, 650m, "舒适多人房，需确认空房", now);
      UpsertRoom(context, schoolId, "雅思校区四人房（上下床）", 4, 700m, "主校区多人房", now);
      UpsertRoom(context, schoolId, "雅思校区双人房B", 4, 840m, "双人房选择", now);
      UpsertRoom(context, schoolId, "雅思校区双人房A", 4, 870m, "双人房选择", now);
      UpsertRoom(context, schoolId, "雅思校区单人房C", 4, 970m, "主校区单人房入门选择", now);
      UpsertRoom(context, schoolId, "雅思校区单人房B", 4, 1150m, "套间房型；两房共用客厅，B房内有独立卫生间", now);
      UpsertRoom(context, schoolId, "雅思校区单人房A", 4, 1250m, "主校区标准单人房", now);
      UpsertRoom(context, schoolId, "雅思校区亲子2–3人房", 4, 780m, "双人间／加床；价格按每位学生计算", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；原价USD 100，思达报名免注册费", now);
      UpsertFee(context, schoolId, "免注册费优惠", 100m, UsdCurrencyId, "前期支付优惠；思达报名免收USD 100注册费", now);
      UpsertFee(context, schoolId, "思达折扣", 0.95m, UsdCurrencyId, "前期支付优惠；课程费与住宿费按95折计算", now);
      UpsertFee(context, schoolId, "常规淡季优惠", 150m, UsdCurrencyId, "前期支付优惠；2026/12/31前注册，未覆盖2026/6/28-8/22旺季的课程每满4周减USD 150", now);
      UpsertFee(context, schoolId, "12周以上额外优惠", 100m, UsdCurrencyId, "前期支付优惠；学习12周及以上一次性减USD 100", now);
      UpsertFee(context, schoolId, "长期优惠", 100m, UsdCurrencyId, "前期支付优惠；16周减USD 100，之后每增加2周叠加USD 25，可与其他优惠叠加", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "前期支付费用；2026/6/28-8/22按每名学生实际重叠学习周收取USD40/周；同一周课程与住宿只计一次；不参与优惠", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "前期支付费用；2027/6/27-8/22按每名学生实际重叠学习周收取USD60/周；同一周课程与住宿只计一次；不参与优惠，旺季课程不享常规淡季优惠", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "到校支付费用；一次办理通常有效6个月，更换学校需重新办理", now);
      UpsertFee(context, schoolId, "SSP-E Card", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，一次性费用", now);
      UpsertFee(context, schoolId, "ACR-I Card", 4000m, PhpCurrencyId, "到校支付费用；第一次签证续签时预计办理，以学校及移民局要求为准", now);
      UpsertFee(context, schoolId, "水电费", 3000m, PhpCurrencyId, "到校支付费用；每4周PHP 3,000，超额用电另收PHP 25/kW", now);
      UpsertFee(context, schoolId, "签证延签", 6210m, PhpCurrencyId, "到校支付费用；按选择的30天或59天旅游签证和完整停留跨度估算，每次延长30天，实际以学校及移民局收费为准", now);
      UpsertFee(context, schoolId, "校内预存款", 4000m, PhpCurrencyId, "到校支付费用；每4周PHP 4,000，用于教材、洗衣、复印、选修课和周末餐食等，按实际扣费；另行准备且不计入学杂费及人民币预估合计", now);
      UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "马尼拉机场接机", 3000m, PhpCurrencyId, "到校支付费用；按需选择，指定周日团体接机", now);
      UpsertFee(context, schoolId, "克拉克机场接机", 3000m, PhpCurrencyId, "到校支付费用；学生自由选择，指定周日团体接机，报价默认数量为0", now);
      UpsertFee(context, schoolId, "房间押金", 4000m, PhpCurrencyId, "到校支付费用；不计入学杂费合计，退房检查无损坏及欠费后退还", now);
      UpsertFee(context, schoolId, "洗衣服务", 1200m, PhpCurrencyId, "到校支付参考；默认数量为0且不计入合计，洗烘PHP 150/7kg，单洗或单烘PHP 100/7kg", now);

      RemoveFee(context, schoolId, "SSP I-Card");
      RemoveFee(context, schoolId, "ACR I-Card");
      RemoveFee(context, schoolId, "教材费");
      RemoveFee(context, schoolId, "教材费（6册以上）");
      RemoveFee(context, schoolId, "宿舍保证金");
      RemoveFee(context, schoolId, "洗衣费");
      RemoveFee(context, schoolId, "指定接机");

      await context.SaveChangesAsync();
    }

    private static async Task SeedBeciPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == BeciSchoolId || x.Name == BeciSchoolName || x.Name == LegacyBeciSchoolName || x.Name == ApiBeciSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = BeciSchoolId,
          Name = BeciSchoolName,
          CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = BeciSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string beciLessonNote = "API BECI 2026年4周USD费用参考；所有思达学生优惠USD 100注册费；1/2/3周课程费和住宿费均按4周价的40%/60%/80%计算；2026/2/8-6/14或2026/9/6-12/27入学，整段课程费与住宿费9折；8/12/16/20/24周长期折扣分别为USD 50/100/200/300/400，可与淡季优惠叠加；2026/6/28-8/22按每名学生的实际重叠学习周收取USD40，2027/6/27-8/22收取USD60，课程与住宿同周只计一次且不参与优惠；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "EOP Working Holiday", 4);
      RemoveLesson(context, schoolId, "City SPEED ESL", 4);
      RemoveLesson(context, schoolId, "City FLEXI LITE ESL", 4);
      RemoveLesson(context, schoolId, "City FLEXI SPEED ESL", 4);
      RemoveLesson(context, schoolId, "City BizSpeak", 4);
      RemoveLesson(context, schoolId, "City IELTS", 4);

      UpsertLesson(context, schoolId, "EOP Lite ESL", 4, 670m, "2节一对一 + 2节团体课 + 2节夜间选修课", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP SPEED ESL", 4, 870m, "4节一对一 + 2节团体课 + 2节夜间选修课", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP Sparta ESL", 4, 900m, "4节一对一 + 1节SP口语课 + 2节团体课 + 2节必修晚课", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP IELTS", 4, 900m, "4节一对一 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP TOEIC", 4, 850m, "4节一对一 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP Junior ESL", 4, 1300m, "5节一对一 + 1节SP口语课 + 2节必修课", now, beciLessonNote);
      UpsertLesson(context, schoolId, "EOP Junior IELTS", 4, 1400m, "4节一对一 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "Sparta 24 ESL", 4, 900m, "4节一对一 + 1节SP口语课 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "Sparta TOEIC", 4, 850m, "5节一对一 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "Sparta IELTS", 4, 900m, "4节一对一 + 2节团体课 + 3节必修晚课与考试", now, beciLessonNote);
      UpsertLesson(context, schoolId, "Sparta IELTS Guarantee（12周）", 4, 1100m, "4节一对一 + 2节团体课 + 3节必修晚课与考试；12周保证班，12周起报", now, beciLessonNote);
      const string beciCityEveningNote = "；夜间一对一上课时间为17:00-21:00，每门课程较常规日间安排少1节一对一";
      UpsertLesson(context, schoolId, "City LITE ESL", 4, 670m, "2节一对一 + 2节团体课 + 2节选修课" + beciCityEveningNote, now, beciLessonNote);
      UpsertLesson(context, schoolId, "City Native ESL", 4, 900m, "4节一对一 + 2节团体课 + 2节选修课" + beciCityEveningNote, now, beciLessonNote);
      UpsertLesson(context, schoolId, "City Unlimited ESL", 4, 900m, "最多8节一对一 + 2节选修课" + beciCityEveningNote, now, beciLessonNote);
      UpsertLesson(context, schoolId, "City Junior ESL", 4, 1300m, "5节一对一 + 1节SP口语课 + 2节选修课" + beciCityEveningNote, now, beciLessonNote);

      RemoveRoom(context, schoolId, "EOP 校内四人房", 4);
      RemoveRoom(context, schoolId, "EOP 校内三人房", 4);
      RemoveRoom(context, schoolId, "EOP 校内双人房", 4);
      RemoveRoom(context, schoolId, "EOP 校内单人房", 4);
      RemoveRoom(context, schoolId, "EOP Mansion Regular Single", 4);
      RemoveRoom(context, schoolId, "EOP Mansion Master Single", 4);
      RemoveRoom(context, schoolId, "Sparta 四人房", 4);
      RemoveRoom(context, schoolId, "Sparta 3+1 Buddy 房", 4);
      RemoveRoom(context, schoolId, "City Studio 四人房", 4);
      RemoveRoom(context, schoolId, "City Studio 双人房", 4);
      RemoveRoom(context, schoolId, "City Semi Single", 4);
      RemoveRoom(context, schoolId, "City Semi Master Single", 4);
      RemoveRoom(context, schoolId, "City Studio 单人房", 4);

      UpsertRoom(context, schoolId, "EOP 豪华单人房（Master校外）", 4, 1100m, "校外Master房型，需确认空房与入住安排", now);
      UpsertRoom(context, schoolId, "EOP 常规单人房", 4, 950m, "40岁以上学生仅可选择单人房", now);
      UpsertRoom(context, schoolId, "EOP 双人房", 4, 750m, "需按档期确认空房", now);
      UpsertRoom(context, schoolId, "EOP 三人房", 4, 670m, "预算与室友数量较平衡", now);
      UpsertRoom(context, schoolId, "EOP 四人房（女生）", 4, 570m, "女生房型，需按档期确认空房", now);
      UpsertRoom(context, schoolId, "Sparta 3+1宿舍", 4, 800m, "不同国籍学生与老师同住，强化英语环境", now);
      UpsertRoom(context, schoolId, "Sparta 普通四人间", 4, 700m, "Sparta预算房型，需遵守校区强管理规则", now);
      UpsertRoom(context, schoolId, "City Studio单人间", 4, 1250m, "City独立空间最高，预算较高", now);
      UpsertRoom(context, schoolId, "City Studio双人间", 4, 800m, "仅限兄弟姐妹、同性朋友或夫妻等条件使用", now);
      UpsertRoom(context, schoolId, "City Studio双人间（夫妻同行每人）", 4, 750m, "一对夫妇共同使用Studio双人间时的每人价格", now);
      UpsertRoom(context, schoolId, "City Studio四人间（上下铺）", 4, 600m, "City预算入口，适合成人弹性学习", now);
      UpsertRoom(context, schoolId, "City Semi Master单人间", 4, 1050m, "City更高规格单人房", now);
      UpsertRoom(context, schoolId, "City Semi单人间", 4, 900m, "兼顾隐私与预算的City房型", now);

      RemoveFee(context, schoolId, "旺季附加费");
      RemoveFee(context, schoolId, "教材费（Lite/BizSpeak）");
      RemoveFee(context, schoolId, "教材费（Speed/Working Holiday/Native）");
      RemoveFee(context, schoolId, "教材费（Sparta/IELTS/TOEIC/Unlimited）");
      RemoveFee(context, schoolId, "洗衣费（EOP/Sparta）");
      RemoveFee(context, schoolId, "洗衣费（City）");
      RemoveFee(context, schoolId, "指定接机");
      RemoveFee(context, schoolId, "个别接机");
      RemoveFee(context, schoolId, "送机到克拉克");
      RemoveFee(context, schoolId, "签证延签第二次");
      RemoveFee(context, schoolId, "签证延签第三次");
      RemoveFee(context, schoolId, "签证延签第四次");
      RemoveFee(context, schoolId, "签证延签第五次");

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；每名学生原价USD 100", now);
      UpsertFee(context, schoolId, "思达免注册费优惠", 100m, UsdCurrencyId, "前期支付优惠；所有通过思达报名的学生均优惠USD 100注册费", now);
      UpsertFee(context, schoolId, "2026淡季折扣", 0.9m, UsdCurrencyId, "前期支付优惠；2026/2/8-6/14或2026/9/6-12/27入学，整段课程费与住宿费按9折计算", now);
      UpsertFee(context, schoolId, "长期优惠", 50m, UsdCurrencyId, "前期支付优惠；8/12/16/20/24周分别减USD 50/100/200/300/400；淡季9折后再扣减", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "前期支付费用；2026/6/28-8/22按每名学生实际重叠学习周收取USD40/周；同一周课程与住宿只计一次，不参与折扣", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "前期支付费用；2027/6/27-8/22按每名学生实际重叠学习周收取USD60/周；同一周课程与住宿只计一次，不参与任何优惠", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "到校支付费用；特别学习许可，通常到校支付", now);
      UpsertFee(context, schoolId, "SSP E-Card", 4500m, PhpCurrencyId, "到校支付费用；与SSP相关的电子卡申请费用", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4000m, PhpCurrencyId, "到校支付费用；长期学习或延签时通常需要", now);
      UpsertFee(context, schoolId, "签证延签", 4940m, PhpCurrencyId, "到校支付费用；每次延长30天暂按PHP 4,940预估，最终以移民局实际情况和实收为准", now);
      UpsertFee(context, schoolId, "ID Card", 200m, PhpCurrencyId, "到校支付费用；学生证，含照片，一次性费用", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "到校支付费用；每开始8个课程周暂按一套PHP 2,000预估，实际按课程和学校发放教材为准", now);
      UpsertFee(context, schoolId, "宿舍保证金", 3000m, PhpCurrencyId, "到校支付费用；退房检查后按学校规则退还", now);
      UpsertFee(context, schoolId, "水电费", 3000m, PhpCurrencyId, "到校支付费用；4周参考，按学校规则调整", now);
      UpsertFee(context, schoolId, "维护费", 1000m, PhpCurrencyId, "到校支付费用；4周参考", now);
      UpsertFee(context, schoolId, "洗衣服务", 1500m, PhpCurrencyId, "到校支付费用；每4周参考，每周一至周四送洗，含洗涤、烘干和折叠", now);
      UpsertFee(context, schoolId, "马尼拉机场接机", 3000m, PhpCurrencyId, "到校支付费用；按需选择，指定周日团体接机", now);
      UpsertFee(context, schoolId, "克拉克机场接机", 3000m, PhpCurrencyId, "到校支付费用；指定周日团体接机", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedJicPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == JicSchoolId || x.Name == JicSchoolName || x.Name == LegacyJicSchoolName || x.Name == JicAcademyBaguioName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = JicSchoolId,
          Name = JicSchoolName,
          CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = JicSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2002, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string jicLessonNote = "Baguio JIC 2026年5月最新价目表的4周USD课程费；1/2/3周按4周价40%/65%/85%，最终以学校正式账单为准";

      RemoveLesson(context, schoolId, "Challenger ESL Flex", 4);
      UpsertLesson(context, schoolId, "Challenger ESL Lite", 4, 760m, "2节一对一主课 + 2节一对一核心课 + 2节团体课 + 2节特别课程（每日8节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger ESL Core", 4, 860m, "3节一对一主课 + 2节一对一核心课 + 2节团体课 + 2节特别课程（每日9节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger ESL Standard", 4, 960m, "4节一对一主课 + 2节一对一核心课 + 2节团体课 + 2节特别课程（每日10节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger IELTS Lite", 4, 960m, "4节一对一 + 2节团体课 + 2节特别课程（每日8节）；词汇测试与夜间任务按管理模式为必修或选修；斯巴达每周模考，半斯巴达每两周模考", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger IELTS Core", 4, 1010m, "5节一对一 + 2节团体课 + 2节特别课程（每日9节）；词汇测试与夜间任务按管理模式为必修或选修；斯巴达每周模考，半斯巴达每两周模考", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger IELTS Standard", 4, 1060m, "6节一对一 + 2节团体课 + 2节特别课程（每日10节）；词汇测试与夜间任务按管理模式为必修或选修；斯巴达每周模考，半斯巴达每两周模考", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Challenger IELTS Guarantee 雅思保分班", 4, 1060m, "6节一对一 + 2节团体课 + 2节特别课程（每日10节）；词汇测试、夜间任务及模考按管理模式执行；保分班每开始8周另付PHP 18,000", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Speaking Starter 7", 4, 800m, "4节一对一 + 1节团体课 + 2节选修课", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Speaking Pro 8", 4, 975m, "5节一对一 + 1节团体课 + 2节选修课", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Speaking Master 8", 4, 1150m, "6节一对一 + 1节团体课 + 2节选修课", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium 主题英语 TEP 8", 4, 800m, "3节一对一 + 3节团体课 + 2节选修课（每日8节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium 主题英语 TEP 9", 4, 900m, "4节一对一 + 3节团体课 + 2节选修课（每日9节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium 主题英语 TEP 10", 4, 1000m, "5节一对一 + 3节团体课 + 2节选修课（每日10节）", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Active Senior 5", 4, 600m, "3节一对一 + 2节选修课；适合40岁以上学生，兼顾旅游与休闲", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Active Senior 6", 4, 700m, "4节一对一 + 2节选修课；适合40岁以上学生，兼顾旅游与休闲", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Working Holiday 8", 4, 900m, "3节一对一 + 3节团体课 + 2节选修课", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium 托业 TOEIC", 4, 900m, "3节一对一 + 3节团体课 + 2节选修课", now, jicLessonNote);
      UpsertLesson(context, schoolId, "Premium Business Master 8", 4, 1150m, "6节一对一 + 2节选修课", now, jicLessonNote);

      RemoveLesson(context, schoolId, "Premium Speaking Starter", 4);
      RemoveLesson(context, schoolId, "Premium Speaking Pro", 4);
      RemoveLesson(context, schoolId, "Premium Speaking Master", 4);
      RemoveLesson(context, schoolId, "Premium TEP ESL 8", 4);
      RemoveLesson(context, schoolId, "Premium TEP ESL 9", 4);
      RemoveLesson(context, schoolId, "Premium TEP ESL 10", 4);
      RemoveLesson(context, schoolId, "Premium 主题英语TEP 8", 4);
      RemoveLesson(context, schoolId, "Premium 主题英语TEP 9", 4);
      RemoveLesson(context, schoolId, "Premium 主题英语TEP 10", 4);
      RemoveLesson(context, schoolId, "Premium Working Holiday", 4);
      RemoveLesson(context, schoolId, "Premium TOEIC", 4);
      RemoveLesson(context, schoolId, "Premium Business Master", 4);
      RemoveLesson(context, schoolId, "Challenger IELTS Guarantee", 4);
      RemoveLesson(context, schoolId, "Premium 托业", 4);
      RemoveLesson(context, schoolId, "Premium 青少年课程", 4);
      RemoveLesson(context, schoolId, "Premium 监护人课程", 4);
      RemoveLesson(context, schoolId, "Premium 青少年课程 Junior", 4);
      RemoveLesson(context, schoolId, "Premium 监护人课程 Guardian", 4);

      UpsertRoom(context, schoolId, "Challenger 单人间（标准）", 4, 1300m, "主校区标准单人间", now);
      UpsertRoom(context, schoolId, "Challenger 双人间（标准）", 4, 800m, "主校区标准双人间", now);
      UpsertRoom(context, schoolId, "Challenger 四人间（复式）", 4, 750m, "主校区复式四人间", now);
      UpsertRoom(context, schoolId, "Challenger 四人间（上下铺）", 4, 600m, "主校区上下铺四人间；默认预算参考", now);
      UpsertRoom(context, schoolId, "Premium 单人间（无阳台）", 4, 1250m, "高级校区无阳台单人间", now);
      UpsertRoom(context, schoolId, "Premium 单人间（带阳台）", 4, 1450m, "高级校区带阳台单人间", now);
      UpsertRoom(context, schoolId, "Premium 双人间（无阳台）", 4, 850m, "高级校区无阳台双人间", now);
      UpsertRoom(context, schoolId, "Premium 双人间（带阳台）", 4, 950m, "高级校区带阳台双人间", now);
      UpsertRoom(context, schoolId, "Premium 四人间（无阳台）", 4, 650m, "高级校区无阳台上下铺四人间", now);
      UpsertRoom(context, schoolId, "Premium 四人间（带阳台）", 4, 750m, "高级校区带阳台上下铺四人间", now);

      RemoveRoom(context, schoolId, "Challenger 单人房", 4);
      RemoveRoom(context, schoolId, "Challenger 双人房", 4);
      RemoveRoom(context, schoolId, "Challenger 四人房Loft", 4);
      RemoveRoom(context, schoolId, "Challenger 四人房Studio", 4);
      RemoveRoom(context, schoolId, "Premium 单人房A Balcony", 4);
      RemoveRoom(context, schoolId, "Premium Semi Single / 1F Single Use", 4);
      RemoveRoom(context, schoolId, "Premium 双人房A Balcony", 4);
      RemoveRoom(context, schoolId, "Premium 双人房B No Balcony", 4);
      RemoveRoom(context, schoolId, "Premium 四人房A Balcony", 4);
      RemoveRoom(context, schoolId, "Premium 四人房B No Balcony", 4);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；每位新生一次性USD 100；老学员、在校延长及通过思达报名12周以上学生免收", now);
      UpsertFee(context, schoolId, "1-3周短期课程与住宿比例", 40m, UsdCurrencyId, "学校2026年5月价目表：1周40%、2周65%、3周85%，均按对应4周课程费与住宿费计算", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "前期支付费用；仅2026/06/28-08/22实际就读的课程周按USD 40/周收取", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "前期支付费用；2027/06/27–08/22按每名学生实际重叠学习周收取USD60/周；同一周课程与住宿只计一次，不参与任何优惠", now);
      UpsertFee(context, schoolId, "2026下半年淡季四人房优惠", 150m, UsdCurrencyId, "到校日2026/08/23-2027/01/09；每完整4周减USD 150；最低4周，不适用于在校延长", now);
      UpsertFee(context, schoolId, "2026下半年淡季单人双人房优惠", 50m, UsdCurrencyId, "到校日2026/08/23-2027/01/09；每完整4周减USD 50；最低4周，不适用于在校延长", now);
      UpsertFee(context, schoolId, "2027淡季四人房优惠", 100m, UsdCurrencyId, "到校日2027/02/21-06/26或2027/08/22-2028/01/08；每完整4周减USD 100；不适用于在校延长", now);
      UpsertFee(context, schoolId, "2027淡季单人双人房优惠", 50m, UsdCurrencyId, "到校日2027/02/21-06/26或2027/08/22-2028/01/08；Premium单人房仅无阳台雅房；每完整4周减USD 50", now);
      UpsertFee(context, schoolId, "长期优惠", 300m, UsdCurrencyId, "2026/03/08及以后报名并到校，12/16/20/24周分别减USD 300/400/500/600；可用于在校延长并与其他优惠叠加", now);
      UpsertFee(context, schoolId, "2026圣诞及节日优惠", 200m, UsdCurrencyId, "双人或四人房；到校日2026/11/29-12/13或2026/12/27-2027/01/10；一次减USD 200，不适用于在校延长", now);
      UpsertFee(context, schoolId, "2027圣诞及节日优惠", 150m, UsdCurrencyId, "双人或四人房；到校日2027/11/28-12/12或2027/12/26-2028/01/09；一次减USD 150，不适用于在校延长", now);
      UpsertFee(context, schoolId, "BESA优惠", 100m, UsdCurrencyId, "报名日2026/04/01-06/30且到校日2026/08/23-12/13；每完整4周减USD 100，6周仅减USD 100；不可用于在校延长", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；按报名学习时长办理，续费及换校需要重新办理", now);
      UpsertFee(context, schoolId, "SSP-E CARD", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I CARD外国人身份证", 4000m, PhpCurrencyId, "到校支付费用；30天旅游签证学习超过4周，或59天旅游签证学习超过8周时，首次续签办理一次", now);
      UpsertFee(context, schoolId, "维护管理费", 1200m, PhpCurrencyId, "到校支付费用；设施管理及维护，每4周1,200比索；6周按1.5个计费单位预估", now);
      UpsertFee(context, schoolId, "水电费", 3000m, PhpCurrencyId, "到校支付费用；每4周参考；6周按1.5个计费单位预估", now);
      UpsertFee(context, schoolId, "马尼拉机场接机", 3000m, PhpCurrencyId, "周日BESA团体接机；非BESA参考：1人12,000、2人6,000/人、3人以上4,000/人", now);
      UpsertFee(context, schoolId, "克拉克机场接机", 2500m, PhpCurrencyId, "周日BESA团体接机；非BESA参考：1人7,000、2人4,000/人、3人以上3,000/人", now);
      UpsertFee(context, schoolId, "签证续签", 4940m, PhpCurrencyId, "30天旅游签证超过4周开始续签；59天旅游签证超过8周开始续签（从6,210比索那一次算起）；之后每增加4周估算1次，各次参考PHP 4,940/6,210/4,240/4,240/4,240", now);
      UpsertFee(context, schoolId, "Challenger教材费 ESL Lite", 1500m, PhpCurrencyId, "每开始4周；实际按课程与到校领用为准", now);
      UpsertFee(context, schoolId, "Challenger教材费 ESL Core", 1600m, PhpCurrencyId, "每开始4周；实际按课程与到校领用为准", now);
      UpsertFee(context, schoolId, "Challenger教材费 ESL Standard", 1700m, PhpCurrencyId, "每开始4周；实际按课程与到校领用为准", now);
      UpsertFee(context, schoolId, "Challenger教材费 IELTS", 1900m, PhpCurrencyId, "Lite/Core/Standard/Guarantee每开始4周；实际按到校领用为准", now);
      UpsertFee(context, schoolId, "Premium教材费 Speaking Starter 7", 1500m, PhpCurrencyId, "每开始4周；Speaking Pro 8未在最新学杂费表中单列，须确认", now);
      UpsertFee(context, schoolId, "Premium教材费 Speaking Master 8", 1900m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 TEP 8", 1500m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 TEP 9", 1600m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 TEP 10", 1700m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 Active Senior 5", 1100m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 Active Senior 6", 1200m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 TOEIC / Working Holiday 8", 1600m, PhpCurrencyId, "每开始4周", now);
      UpsertFee(context, schoolId, "Premium教材费 Business Master 8", 1900m, PhpCurrencyId, "每开始4周", now);
      RemoveFee(context, schoolId, "Premium教材费 Junior");
      RemoveFee(context, schoolId, "Premium教材费 Guardian");
      UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "到校支付费用；一次性费用，包含拍摄照片", now);
      UpsertFee(context, schoolId, "洗衣服务", 1200m, PhpCurrencyId, "到校支付费用；每4周参考，每周2次，包含洗涤、烘干和折叠；6周按1.5个单位预估", now);
      UpsertFee(context, schoolId, "宿舍押金", 3000m, PhpCurrencyId, "到校支付费用；每人一次，不计入学杂费合计；无损坏及欠费时按校规退还", now);
      UpsertFee(context, schoolId, "非标准周抵离校参考费", 8000m, PhpCurrencyId, "仅非周日抵达或非周六离校时参考；标准周日到校、周六离校不收取", now);
      UpsertFee(context, schoolId, "IELTS保分班额外费用", 18000m, PhpCurrencyId, "到校支付费用；仅IELTS Guarantee雅思保分班，每开始8周计入，具体保证条件须确认", now);
      UpsertFee(context, schoolId, "Challenger特别选修课", 2000m, PhpCurrencyId, "到校支付费用；仅主动选择时按每4周计入，6周按1.5个单位预估", now);

      foreach (var obsoleteFeeName in new[]
      {
        "SSP", "SSP I-Card", "ACR I-Card", "签证延签第二次", "签证延签第三次", "签证延签第四次", "签证延签第五次",
        "ID Card", "洗衣费", "管理费", "教材费", "教材费（ESL Lite）", "教材费（ESL Core）", "教材费（ESL Standard / TOEIC Lite）",
        "教材费（TOEIC Standard）", "教材费（IELTS）", "IELTS保证班参加费", "指定接机"
      })
      {
        RemoveFee(context, schoolId, obsoleteFeeName);
      }

      await context.SaveChangesAsync();
    }

    private static async Task SeedMonolPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x => x.Id == MonolSchoolId || x.Name == MonolSchoolName || x.Name == LegacyMonolChineseSchoolName || x.Name == LegacyMonolSchoolName || x.Name == MonolFullSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = MonolSchoolId,
          Name = MonolSchoolName,
          CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = MonolSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string monolLessonNote = "MONOL 2026年价目表4周美元费用参考；除注册费外，课程和住宿费用以4周为单位，最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "ESL 4", 4, 750m, "4节一对一 + 4节团体选修课 + 健身选修课", now, monolLessonNote);
      UpsertLesson(context, schoolId, "General ESL", 4, 900m, "5节一对一 + 4节团体选修课 + 健身选修课", now, monolLessonNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1000m, "5节一对一 + 4节团体选修课 + 健身选修课；每周五模拟考试", now, monolLessonNote);
      UpsertLesson(context, schoolId, "LEAP English", 4, 1150m, "5节一对一 + 4节团体选修课 + 健身选修课", now, monolLessonNote);

      RemoveRoom(context, schoolId, "Single Room", 4);
      RemoveRoom(context, schoolId, "Deluxe Room", 4);
      RemoveRoom(context, schoolId, "Semi-Single Room", 4);
      RemoveRoom(context, schoolId, "Capsule Six Room", 4);
      UpsertRoom(context, schoolId, "Premium Single Room", 4, 1100m, "", now);
      UpsertRoom(context, schoolId, "Standard Single Room", 4, 750m, "", now);
      UpsertRoom(context, schoolId, "Small Single Room", 4, 650m, "大单间改造为两个小房间，两人共用一个洗手间", now);
      UpsertRoom(context, schoolId, "Triple Room", 4, 500m, "", now);
      UpsertRoom(context, schoolId, "Quad Room (Capsule Bunks)", 4, 400m, "胶囊房", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；MONOL 2026年价目表列出的一次性注册费", now);
      UpsertFee(context, schoolId, "思达免注册费优惠", 100m, UsdCurrencyId, "前期支付优惠；通过思达报名免100美元注册费", now);
      UpsertFee(context, schoolId, "淡季课程优惠", 100m, UsdCurrencyId, "前期支付优惠；每满4周课程费减100美元；2026/12/31或之前报名并在主校区学习及住宿；2027/6/27—8/22不适用", now);
      UpsertFee(context, schoolId, "淡季住宿优惠", 100m, UsdCurrencyId, "前期支付优惠；每满4周住宿费减100美元；2026/12/31或之前报名并在主校区学习及住宿；2027/6/27—8/22不适用", now);
      UpsertFee(context, schoolId, "SNS单人房活动优惠", 100m, UsdCurrencyId, "前期支付优惠；2026/12/31或之前报名，仅标准单人间和小单间，每完整4周减100美元；任一指定社交平台发布一篇在校故事；2027/6/27—8/22不适用，活动可能提前关闭", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/06/27–08/22按每名学生实际重叠学习周收取60美元；同一周课程与住宿只计一次；不参与任何优惠", now);
      UpsertFee(context, schoolId, "淡季工作日早餐", 0m, UsdCurrencyId, "优惠说明；2027/12/31前上课日提供免费早餐，周末及节假日除外", now);
      UpsertFee(context, schoolId, "16周长住优惠", 150m, UsdCurrencyId, "2026/9/7—12/31报名，在主校区学习及住宿16周；取消或缩短学期则失效", now);
      UpsertFee(context, schoolId, "20周长住优惠", 200m, UsdCurrencyId, "2026/9/7—12/31报名，在主校区学习及住宿20周；取消或缩短学期则失效", now);
      UpsertFee(context, schoolId, "24周长住优惠", 300m, UsdCurrencyId, "2026/9/7—12/31报名，在主校区学习及住宿24周；取消或缩短学期则失效", now);
      UpsertFee(context, schoolId, "圣诞新年优惠", 100m, UsdCurrencyId, "2026/11/29—2027/1/10抵达，在主校区学习及住宿至少4周，每人一次", now);
      UpsertFee(context, schoolId, "追加一对一（ESL）", 150m, UsdCurrencyId, "前期支付费用；Additional One-on-One Classes，ESL 4周参考", now);
      UpsertFee(context, schoolId, "追加一对一（IELTS）", 165m, UsdCurrencyId, "前期支付费用；Additional One-on-One Classes，IELTS 4周参考", now);
      UpsertFee(context, schoolId, "追加一对一（LEAP）", 180m, UsdCurrencyId, "前期支付费用；Additional One-on-One Classes，LEAP 4周参考", now);
      RemoveFee(context, schoolId, "Security Deposit");
      RemoveFee(context, schoolId, "SSP Application");
      RemoveFee(context, schoolId, "SSP ACR I-Card");
      RemoveFee(context, schoolId, "TVV ACR I-Card");
      RemoveFee(context, schoolId, "签证延签8周");
      RemoveFee(context, schoolId, "签证延签12周");
      RemoveFee(context, schoolId, "签证延签16周");
      RemoveFee(context, schoolId, "签证延签20周");
      RemoveFee(context, schoolId, "签证延签24周");
      RemoveFee(context, schoolId, "马尼拉团体接机");
      RemoveFee(context, schoolId, "马尼拉个人接机");
      RemoveFee(context, schoolId, "克拉克团体接机");
      RemoveFee(context, schoolId, "克拉克个人接机");
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；有效期6个月，换校通常需重新办理", now);
      UpsertFee(context, schoolId, "SSP-I Card", 4500m, PhpCurrencyId, "到校支付费用；入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I Card 外国人身份证", 4000m, PhpCurrencyId, "到校支付费用；第一次签证续签时办理", now);
      UpsertFee(context, schoolId, "签证续签", 4940m, PhpCurrencyId, "到校支付费用；每次30天，按学习周期和移民局实收计算", now);
      UpsertFee(context, schoolId, "教材费", 2000m, PhpCurrencyId, "到校支付费用；每4周参考；使用电子教材免费，需自带电子设备", now);
      UpsertFee(context, schoolId, "学生证", 130m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "马尼拉机场接机", 3000m, PhpCurrencyId, "到校支付费用；按需选择，周日固定时间团体接机", now);
      UpsertFee(context, schoolId, "克拉克机场接机", 3000m, PhpCurrencyId, "到校支付费用；按需选择，周日固定时间团体接机", now);
      UpsertFee(context, schoolId, "房间押金", 4000m, PhpCurrencyId, "到校支付费用；不计入学杂费合计，无损坏及欠费毕业时退还", now);
      UpsertFee(context, schoolId, "餐费", 14000m, PhpCurrencyId, "到校支付费用；约150–250比索/餐，4周约14,000比索，按实际点餐支付，不计入学杂费合计", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedMonolSpartaPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == MonolSpartaSchoolId ||
        x.Name == MonolSpartaSchoolName ||
        x.Name == LegacyMonolSpartaSchoolName ||
        x.Name == "MONOL Sparta");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = MonolSpartaSchoolId,
          Name = MonolSpartaSchoolName,
          CreatedDate = now,
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = MonolSpartaSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = now;
        }
      }

      var schoolId = school.Id;
      const string sourceNote = "MONOL Sparta Campus 2026年9月资料；课程与住宿均按完整4周列价，1–3周须向学校单独询价";

      UpsertLesson(context, schoolId, "Booster ESL", 4, 950m, "6节一对一、2节选修团体课、1节晚间选修团体课、1节单词与句子测试；每天至少10节学习安排", now, sourceNote);
      UpsertLesson(context, schoolId, "Master IELTS", 4, 950m, "5节一对一、3节团体课、1节晚间选修团体课、1节单词与句子测试；每天至少10节学习安排", now, sourceNote);

      UpsertRoom(context, schoolId, "Premium Single Room", 4, 1200m, "高级单人间；住宿费包含平日三餐及周末、节假日一餐", now);
      UpsertRoom(context, schoolId, "Standard Single Room", 4, 1050m, "标准单人间；住宿费包含平日三餐及周末、节假日一餐", now);
      UpsertRoom(context, schoolId, "Semi Single Room", 4, 900m, "单人雅房；住宿费包含平日三餐及周末、节假日一餐", now);
      UpsertRoom(context, schoolId, "Double Room", 4, 800m, "双人间；住宿费包含平日三餐及周末、节假日一餐", now);
      UpsertRoom(context, schoolId, "Triple Room", 4, 700m, "三人间；住宿费包含平日三餐及周末、节假日一餐", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "学校原价100美元／人；通过思达启航报名的学生全部免除", now);
      UpsertFee(context, schoolId, "2026课程优惠", 100m, UsdCurrencyId, "2026/12/31或之前报名并在斯巴达校区学习与住宿，每完整4周课程费减100美元", now);
      UpsertFee(context, schoolId, "2026住宿优惠", 100m, UsdCurrencyId, "2026/12/31或之前报名并在斯巴达校区学习与住宿，每完整4周住宿费减100美元", now);
      UpsertFee(context, schoolId, "2026 SNS活动", 100m, UsdCurrencyId, "2026/12/31或之前报名并在校学习、住宿；每完整4周在小红书、TikTok、Facebook、Messenger、Instagram、Google Map、Threads等平台发布1条在校故事减100美元；所有房型适用，活动会按报名人数随时结束，叠加资格须确认", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/06/27–08/22按每名学生实际重叠学习周收取60美元；同一周课程与住宿只计一次；不参与任何优惠", now);
      UpsertFee(context, schoolId, "宿舍押金", 100m, UsdCurrencyId, "可退；退还以房间无损坏、无欠费及校规为准，不计入学杂费合计", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "适用于1–24周", now);
      UpsertFee(context, schoolId, "SSP ACR I-CARD", 4500m, PhpCurrencyId, "所有学生均须办理，不因学习周数改变", now);
      UpsertFee(context, schoolId, "TVV ACR I-CARD条件参考", 4000m, PhpCurrencyId, "签证表说明当前持有效SSP ACR时系统无法重复收费，暂不计入；政策恢复时可能收取", now);
      UpsertFee(context, schoolId, "马尼拉机场常规团体接机", 3000m, PhpCurrencyId, "班次与时间须学校确认", now);
      UpsertFee(context, schoolId, "克拉克机场常规团体接机", 3000m, PhpCurrencyId, "班次与时间须学校确认", now);
      UpsertFee(context, schoolId, "马尼拉机场特别个人接机", 12000m, PhpCurrencyId, "整车价，可由同车乘客分摊；须另行确认", now);
      UpsertFee(context, schoolId, "克拉克机场特别个人接机", 7000m, PhpCurrencyId, "整车价，可由同车乘客分摊；须另行确认", now);
      UpsertFee(context, schoolId, "水电费（待确认）", 0m, PhpCurrencyId, "学校费用表与手册未列金额及计费方式，不计入预估合计", now);
      UpsertFee(context, schoolId, "教材费（待确认）", 0m, PhpCurrencyId, "手册说明使用MONOL自编教材，但未提供价格，不计入预估合计", now);
      UpsertFee(context, schoolId, "Academic Admin Fee（待确认）", 0m, PhpCurrencyId, "退款条款提及此费用，但未提供金额与收取条件", now);
      UpsertFee(context, schoolId, "未完成补自习扣款", 25m, PhpCurrencyId, "离校前仍未完成的补自习，每25分钟从宿舍押金扣25比索；仅实际发生时收取", now);
      UpsertFee(context, schoolId, "周末活动交通费参考", 350m, PhpCurrencyId, "每次350–1,200比索，按实际参加行程支付", now);
      UpsertFee(context, schoolId, "59天入境9–12周延签累计", 6210m, PhpCurrencyId, "中国护照办理59天旅游签证", now);
      UpsertFee(context, schoolId, "59天入境13–16周延签累计", 10450m, PhpCurrencyId, "中国护照办理59天旅游签证", now);
      UpsertFee(context, schoolId, "59天入境17–20周延签累计", 14690m, PhpCurrencyId, "中国护照办理59天旅游签证", now);
      UpsertFee(context, schoolId, "59天入境21–24周延签累计", 18930m, PhpCurrencyId, "中国护照办理59天旅游签证", now);
      UpsertFee(context, schoolId, "30天入境5–8周延签累计", 6210m, PhpCurrencyId, "中国护照办理30天旅游签证", now);
      UpsertFee(context, schoolId, "30天入境9–12周延签累计", 10450m, PhpCurrencyId, "中国护照办理30天旅游签证", now);
      UpsertFee(context, schoolId, "30天入境13–16周延签累计", 14690m, PhpCurrencyId, "中国护照办理30天旅游签证", now);
      UpsertFee(context, schoolId, "30天入境17–20周延签累计", 18930m, PhpCurrencyId, "中国护照办理30天旅游签证", now);
      UpsertFee(context, schoolId, "30天入境21–24周延签累计", 23170m, PhpCurrencyId, "中国护照办理30天旅游签证", now);
      UpsertFee(context, schoolId, "香港／澳门4–8周延签累计", 7400m, PhpCurrencyId, "香港14天或澳门7天入境停留；短期分段以签证表为准", now);
      UpsertFee(context, schoolId, "香港／澳门9–12周延签累计", 13610m, PhpCurrencyId, "香港14天或澳门7天入境停留", now);
      UpsertFee(context, schoolId, "香港／澳门13–16周延签累计", 17850m, PhpCurrencyId, "香港14天或澳门7天入境停留", now);
      UpsertFee(context, schoolId, "香港／澳门17–20周延签累计", 22090m, PhpCurrencyId, "香港14天或澳门7天入境停留", now);
      UpsertFee(context, schoolId, "香港／澳门21–24周延签累计", 26330m, PhpCurrencyId, "香港14天或澳门7天入境停留", now);
      UpsertFee(context, schoolId, "页面起始价", 1450m, UsdCurrencyId, "4周活动期起：Booster ESL＋三人间，思达启航免注册费，已计课程及住宿优惠；SNS活动未计入", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedWalesPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == WalesSchoolId ||
        x.Name == WalesSchoolName ||
        x.Name == LegacyWalesSchoolName ||
        x.Name == WalesFullSchoolName ||
        x.Name == WalesShortSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = WalesSchoolId,
          Name = WalesSchoolName,
          CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = WalesSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2006, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string walesLessonNote = "WALES 2026年9月价目表；所列为4周美元课程费，课程费与住宿费分开列示，最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "IELTS Intro", 4);
      RemoveLesson(context, schoolId, "IELTS Standard", 4);

      UpsertLesson(context, schoolId, "EEP Lite", 4, 650m, "3节一对一", now, walesLessonNote);
      UpsertLesson(context, schoolId, "EEP", 4, 800m, "4节一对一 + 1节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Infinity Lite", 4, 750m, "3节一对一 + 1节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Infinity Standard", 4, 880m, "4节一对一 + 2节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Infinity Intensive", 4, 1000m, "5节一对一 + 3节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Infinity Pro", 4, 1200m, "4节一对一 + 3节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Pearson Test of English (PTE)", 4, 1200m, "5节一对一 + 2节团体课；仅开放4、8、12周", now, walesLessonNote);
      UpsertLesson(context, schoolId, "IELTS", 4, 1200m, "5节一对一 + 2节团体课；周一至周四词汇课，周五文章练习", now, walesLessonNote);
      UpsertLesson(context, schoolId, "IELTS Guarantee", 4, 1300m, "6节一对一 + 2节团体课；8周起", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Junior ESL", 4, 1300m, "5节一对一 + 3节团体课", now, walesLessonNote);
      UpsertLesson(context, schoolId, "Junior IELTS", 4, 1400m, "5节一对一 + 2节团体课", now, walesLessonNote);

      RemoveRoom(context, schoolId, "Condo Semi Single", 4);
      RemoveRoom(context, schoolId, "Condo Single with Window", 4);
      RemoveRoom(context, schoolId, "Condo Single", 4);
      RemoveRoom(context, schoolId, "Condo Twin Share", 4);
      RemoveRoom(context, schoolId, "Lower Studio Extra Bed", 4);
      RemoveRoom(context, schoolId, "Upper Studio Extra Bed", 4);
      RemoveRoom(context, schoolId, "Premium Studio Single", 4);
      RemoveRoom(context, schoolId, "Premium Studio Twin Share", 4);
      RemoveRoom(context, schoolId, "Premium Studio Extra Bed", 4);
      RemoveRoom(context, schoolId, "Upper Premium Studio Twin", 4);
      RemoveRoom(context, schoolId, "Upper Premium Studio Parent and Child Triple", 4);
      RemoveRoom(context, schoolId, "Share Type Single with Window", 4);
      RemoveRoom(context, schoolId, "Share Type Single without Window", 4);
      RemoveRoom(context, schoolId, "Share Type Twin", 4);
      RemoveRoom(context, schoolId, "Condo Type Small Single", 4);
      RemoveRoom(context, schoolId, "Condo Type Parent and Child Twin", 4);

      const string studioDescription = "WALES 2026年价目表；书桌、衣柜、冰箱、保险箱及独立卫浴；无厨房且不可烹饪";
      const string premiumStudioDescription = "WALES 2026年价目表；一房一厅，配简易厨房、基本餐具、小冰箱、微波炉、热水壶、电视及保险箱";
      const string shareTypeDescription = "WALES 2026年价目表；顶层复式共享住宅，共4至5间卧室、2间卫浴，共用餐厅、客厅及厨房";
      const string condoDescription = "WALES 2026年价目表；公寓式房型，具体设施和床位安排以学校确认为准";

      UpsertRoom(context, schoolId, "Lower Studio Single", 4, 1200m, studioDescription, now);
      UpsertRoom(context, schoolId, "Lower Studio Family(2)", 4, 900m, studioDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Upper Studio Single", 4, 1300m, studioDescription, now);
      UpsertRoom(context, schoolId, "Upper Studio Family(2)", 4, 1000m, studioDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Upper Premium Studio Single", 4, 1700m, premiumStudioDescription, now);
      UpsertRoom(context, schoolId, "Upper Premium Studio Double", 4, 1200m, premiumStudioDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Upper Premium Studio Family(3)", 4, 1030m, premiumStudioDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Condo Type Semi-Single", 4, 1400m, condoDescription, now);
      UpsertRoom(context, schoolId, "Condo Type Family(3)", 4, 1080m, condoDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Condo Type Family(4)", 4, 1075m, condoDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Share Type Single(Veranda)", 4, 1150m, shareTypeDescription, now);
      UpsertRoom(context, schoolId, "Share Type Single", 4, 1050m, shareTypeDescription, now);
      UpsertRoom(context, schoolId, "Share Type Double", 4, 950m, shareTypeDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Lower Premium Studio Single", 4, 1600m, premiumStudioDescription, now);
      UpsertRoom(context, schoolId, "Lower Premium Studio Double", 4, 1100m, premiumStudioDescription + "；按每人计价", now);
      UpsertRoom(context, schoolId, "Lower Premium Studio Family(3)", 4, 930m, premiumStudioDescription + "；按每人计价", now);

      var unconfirmedWalesEnrollmentFee = context.SchoolFees.FirstOrDefault(x =>
        x.SchoolId == schoolId && x.Name == "报名费（金额需确认）");
      if (unconfirmedWalesEnrollmentFee != null)
      {
        context.SchoolFees.Remove(unconfirmedWalesEnrollmentFee);
      }
      RemoveFee(context, schoolId, "SSP");
      RemoveFee(context, schoolId, "ACR I-Card");
      RemoveFee(context, schoolId, "签证延签8周");
      RemoveFee(context, schoolId, "签证延签12周");
      RemoveFee(context, schoolId, "签证延签16周");
      RemoveFee(context, schoolId, "签证延签20周");
      RemoveFee(context, schoolId, "签证延签24周");
      RemoveFee(context, schoolId, "维护费");
      RemoveFee(context, schoolId, "School ID");

      UpsertFee(context, schoolId, "报名费", 100m, UsdCurrencyId, "前期支付费用；WALES 2026年价目表列示的一次性100美元报名费", now);
      UpsertFee(context, schoolId, "2026年末住宿六折优惠", 0m, UsdCurrencyId, "优惠说明；2026/11/29入学4或6周、或12/13入学4周，所有房型住宿费六折；限10名，在校生不适用，不与其他优惠叠加", now);
      UpsertFee(context, schoolId, "长周数优惠", 0m, UsdCurrencyId, "优惠说明；2025/08/01后注册，并按公告四周一期的BESA开学日（网页按前一天周日抵达）入学，8/12/16/20/24周分别减200/300/400/550/700美元；2026/06/28–08/08旺季每重叠2周减少50美元优惠", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/06/27–08/22按每名学生实际重叠学习周收取60美元；同一周课程与住宿只计一次；不参与任何优惠", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "SSP I-CARD", 4500m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "签证续签（首次）", 6410m, PhpCurrencyId, "到校支付费用；按59天初始停留估算，首次延长30天", now);
      UpsertFee(context, schoolId, "签证续签（后续）", 4440m, PhpCurrencyId, "到校支付费用；首次之后每延长30天", now);
      UpsertFee(context, schoolId, "ACR I-CARD", 4000m, PhpCurrencyId, "到校支付费用；第一次需要签证续签时办理", now);
      UpsertFee(context, schoolId, "管理费", 1000m, PhpCurrencyId, "到校支付费用；每4周", now);
      UpsertFee(context, schoolId, "水电费", 3500m, PhpCurrencyId, "到校支付费用；每4周", now);
      UpsertFee(context, schoolId, "学生证", 300m, PhpCurrencyId, "到校支付费用；一次性费用", now);
      UpsertFee(context, schoolId, "宿舍保证金", 5000m, PhpCurrencyId, "到校支付费用；价表基础合计包含，符合学校条件时退还", now);
      UpsertFee(context, schoolId, "教材费（EEP Lite/EEP/Infinity Lite）", 1500m, PhpCurrencyId, "到校支付费用；每4周", now);
      UpsertFee(context, schoolId, "教材费（其他课程）", 2000m, PhpCurrencyId, "到校支付费用；每4周", now);
      UpsertFee(context, schoolId, "马尼拉团体接机", 3000m, PhpCurrencyId, "到校支付费用；BESA团体接机日，按需选择", now);
      UpsertFee(context, schoolId, "克拉克团体接机", 3000m, PhpCurrencyId, "到校支付费用；BESA团体接机日，按需选择", now);
      UpsertFee(context, schoolId, "马尼拉个人接机", 12000m, PhpCurrencyId, "到校支付费用；按需选择，须提前确认", now);
      UpsertFee(context, schoolId, "克拉克个人接机", 8000m, PhpCurrencyId, "到校支付费用；按需选择，须提前确认", now);
      UpsertFee(context, schoolId, "PTE模拟考试及当地费用", 8000m, PhpCurrencyId, "到校支付费用；4周8,000、8周9,000、12周11,000比索", now);
      UpsertFee(context, schoolId, "IELTS Guarantee考试及当地费用", 18000m, PhpCurrencyId, "到校支付费用；8周以上均列18,000比索", now);
      UpsertFee(context, schoolId, "追加一对一（EEP/Infinity）", 7000m, PhpCurrencyId, "可选费用；每4周", now);
      UpsertFee(context, schoolId, "追加一对一（IELTS）", 8000m, PhpCurrencyId, "可选费用；每4周", now);
      UpsertFee(context, schoolId, "追加一对一（Junior）", 9000m, PhpCurrencyId, "可选费用；每4周", now);
      UpsertFee(context, schoolId, "追加团体课（EEP/Infinity）", 5000m, PhpCurrencyId, "可选费用；每4周", now);
      UpsertFee(context, schoolId, "延住宿（Share Type）", 1000m, PhpCurrencyId, "可选费用；每晚，不含餐", now);
      UpsertFee(context, schoolId, "延住宿（其他房型）", 2000m, PhpCurrencyId, "可选费用；每晚，不含餐", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedImsPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == ImsSchoolId ||
        x.Name == ImsSchoolName ||
        x.Name == "IMS Academy" ||
        x.Name == "IMS Academy Cebu" ||
        x.Name == "International Maekyung School Academy");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = ImsSchoolId,
          Name = ImsSchoolName,
          CreatedDate = new DateTime(2013, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      var schoolId = school.Id;
      var weeks = new[] { 1, 2, 3, 4, 8, 12, 16, 20, 24 };
      Dictionary<int, decimal> Price(params decimal[] values) => weeks.Zip(values).ToDictionary(pair => pair.First, pair => pair.Second);
      // IMS startup data is insert-only: preserve every existing production price, description and timestamp.
      void UpsertLesson(AppDbContext seedContext, Guid targetSchoolId, string name, int week, decimal price, string description, DateTime lastUpdated, string note, int currencyId)
      {
        if (seedContext.SchoolLessons.Any(x => x.SchoolId == targetSchoolId && x.Name == name && x.Week == week)) return;
        seedContext.SchoolLessons.Add(new SchoolLesson { Id = Guid.NewGuid(), SchoolId = targetSchoolId, Name = name, Week = week, Price = price, CurrencyId = currencyId, Description = description, Note = note, LastUpdated = lastUpdated });
      }
      void UpsertRoom(AppDbContext seedContext, Guid targetSchoolId, string name, int week, decimal price, string description, DateTime lastUpdated, int currencyId)
      {
        if (seedContext.SchoolRooms.Any(x => x.SchoolId == targetSchoolId && x.Name == name && x.Week == week)) return;
        seedContext.SchoolRooms.Add(new SchoolRoom { Id = Guid.NewGuid(), SchoolId = targetSchoolId, Name = name, Week = week, Price = price, CurrencyId = currencyId, Description = description, LastUpdated = lastUpdated });
      }
      void UpsertFee(AppDbContext seedContext, Guid targetSchoolId, string name, decimal fee, int currencyId, string description, DateTime lastUpdated)
      {
        if (seedContext.SchoolFees.Any(x => x.SchoolId == targetSchoolId && x.Name == name)) return;
        seedContext.SchoolFees.Add(new SchoolFee { Id = Guid.NewGuid(), SchoolId = targetSchoolId, Name = name, Fee = fee, CurrencyId = currencyId, Description = description, LastUpdated = lastUpdated });
      }
      var courses = new (string Name, string Schedule, Dictionary<int, decimal> Prices)[]
      {
        ("Premium ESL", "每天4节一对一 + 4节团体课", Price(255, 510, 680, 850, 1700, 2550, 3400, 4250, 5100)),
        ("Intensive ESL", "每天6节一对一 + 3节团体课", Price(300, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000)),
        ("Essential ESL 4", "每天4节一对一", Price(210, 420, 560, 700, 1400, 2100, 2800, 3500, 4200)),
        ("Essential ESL 5", "每天5节一对一", Price(255, 510, 680, 850, 1700, 2550, 3400, 4250, 5100)),
        ("Essential ESL 6", "每天6节一对一", Price(300, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000)),
        ("Senior ESL", "每天5节一对一，或4节一对一 + 1节团体课", Price(240, 480, 640, 800, 1600, 2400, 3200, 4000, 4800)),
        ("Working Holiday", "每天4节一对一 + 4节团体课", Price(300, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000)),
        ("Business English", "每天4节一对一 + 4节团体课", Price(300, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000)),
        ("Power Speaking", "每天4节一对一 + 4节团体课", Price(315, 630, 840, 1050, 2100, 3150, 4200, 5250, 6300)),
        ("Mommy TESOL", "每天4节一对一", Price(255, 510, 680, 850, 1700, 2550, 3400, 4250, 5100)),
        ("TESOL Light", "每天5节一对一", Price(270, 540, 720, 900, 1800, 2700, 3600, 4500, 5400)),
        ("TOEIC Speaking", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("OPIC", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("Pre-TOEIC", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("TOEIC", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("TOEIC Guarantee", "每天4节一对一 + 4节团体课", new Dictionary<int, decimal> { [12] = 3450, [16] = 4550, [20] = 5650, [24] = 6900 }),
        ("Pre-IELTS", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("IELTS", "每天4节一对一 + 4节团体课", Price(330, 660, 880, 1100, 2200, 3300, 4400, 5500, 6600)),
        ("IELTS Guarantee", "每天4节一对一 + 4节团体课", new Dictionary<int, decimal> { [12] = 3600, [16] = 4700, [20] = 5800, [24] = 7200 }),
        ("Pre-TOEFL", "每天4节一对一 + 4节团体课", Price(420, 840, 1120, 1400, 2800, 4200, 5600, 7000, 8400)),
        ("Intensive TOEFL", "每天4节一对一 + 4节团体课", Price(420, 840, 1120, 1400, 2800, 4200, 5600, 7000, 8400)),
        ("SAT", "每天6节一对一", Price(420, 840, 1120, 1400, 2800, 4200, 5600, 7000, 8400)),
        ("Junior ESL 6", "每天6节一对一；可按规则接收一名家长的3节一对一，最终最多9节", Price(390, 780, 1040, 1300, 2600, 3900, 5200, 6500, 7800)),
        ("Junior ESL 8", "每天8节一对一；不能接收家长转课", Price(510, 1020, 1360, 1700, 3400, 5100, 6800, 8500, 10200)),
        ("Junior ESL 9", "每天9节一对一；不能接收家长转课", Price(570, 1140, 1520, 1900, 3800, 5700, 7600, 9500, 11400)),
        ("Parents ESL", "每天3节一对一 + 1节团体课；亲子报名家长必须本人注册并购买", Price(240, 480, 640, 800, 1600, 2400, 3200, 4000, 4800)),
      };
      const string lessonNote = "IMS 2026 China USD价目表；课程费与住宿费分开；1、2、3周使用明确价格，不能按4周价倒算；保证班空白周数不得报价";
      foreach (var course in courses)
      {
        foreach (var price in course.Prices)
        {
          UpsertLesson(context, schoolId, course.Name, price.Key, price.Value, course.Schedule, now, lessonNote, UsdCurrencyId);
        }
      }

      var rooms = new (string Name, Dictionary<int, decimal> Prices)[]
      {
        ("单人房", Price(300, 600, 800, 1000, 2000, 3000, 4000, 5000, 6000)),
        ("双人房", Price(255, 510, 680, 850, 1700, 2550, 3400, 4250, 5100)),
        ("三人房", Price(210, 420, 560, 700, 1400, 2100, 2800, 3500, 4200)),
        ("四人房", Price(195, 390, 520, 650, 1300, 1950, 2600, 3250, 3900)),
      };
      foreach (var room in rooms)
      {
        foreach (var price in room.Prices)
        {
          UpsertRoom(context, schoolId, room.Name, price.Key, price.Value, "IMS校内宿舍；按2026美元价目表明确周数计费，空房按日期与性别确认", now, UsdCurrencyId);
        }
      }

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "每名注册学生一次性收取；绝不参加学校活动、思达95折或返校减免", now);
      UpsertFee(context, schoolId, "IMS 2+2达人活动", 0m, UsdCurrencyId, "仅首个淡季完整连续4周段可手动选择，按明确2周课程价与2周住宿价收费；同一次连续学习最多一次；1月及6–8月不适用；须完成学校社交媒体要求", now);
      UpsertFee(context, schoolId, "IMS淡季立减", 300m, UsdCurrencyId, "每个符合淡季月份的完整连续4周段自动减300美元，无需手动选择且不要求总学习期达到12周；手动改选2+2的同一段不重复减免", now);
      UpsertFee(context, schoolId, "IMS长期优惠", 0m, UsdCurrencyId, "按2+2折算后的付费课程周数一次性从课程费减免：8–11周50、12–15周100、16–19周200、20–23周300、24–27周400美元", now);
      UpsertFee(context, schoolId, "思达课程住宿95折", 5m, UsdCurrencyId, "学校活动与固定减免后，仅对剩余课程费和住宿费减5%；内部佣金不在公开页面或图片展示", now);
      UpsertFee(context, schoolId, "SSP", 8000m, PhpCurrencyId, "2026/07/01起当地费用；强制费用", now);
      UpsertFee(context, schoolId, "E-Card", 4000m, PhpCurrencyId, "2026/07/01起当地费用；强制费用", now);
      UpsertFee(context, schoolId, "教材费", 3000m, PhpCurrencyId, "费用表预估；教材按课程和级别不同，最终按实际购买", now);
      UpsertFee(context, schoolId, "学生证", 300m, PhpCurrencyId, "一次性费用", now);
      UpsertFee(context, schoolId, "宿舍/钥匙押金", 3000m, PhpCurrencyId, "费用表TOTAL包含；无损坏并归还钥匙后按学校规则退还", now);
      UpsertFee(context, schoolId, "水费", 500m, PhpCurrencyId, "每住宿周", now);
      UpsertFee(context, schoolId, "基础电费", 500m, PhpCurrencyId, "每住宿周", now);
      UpsertFee(context, schoolId, "空调费", 250m, PhpCurrencyId, "每住宿周；包含100kW/4周，超额30比索/kW", now);
      UpsertFee(context, schoolId, "签证延长（5–8周累计）", 5050m, PhpCurrencyId, "累计5,050比索", now);
      UpsertFee(context, schoolId, "签证延长（9–12周累计）", 11850m, PhpCurrencyId, "累计11,850比索", now);
      UpsertFee(context, schoolId, "签证延长（13–16周累计）", 16300m, PhpCurrencyId, "累计16,300比索", now);
      UpsertFee(context, schoolId, "签证延长（17–20周累计）", 20750m, PhpCurrencyId, "累计20,750比索", now);
      UpsertFee(context, schoolId, "签证延长（21–24周累计）", 25200m, PhpCurrencyId, "累计25,200比索", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4000m, PhpCurrencyId, "从9周起计入一次", now);
      UpsertFee(context, schoolId, "宿务机场接机", 1000m, PhpCurrencyId, "官方TOTAL AMOUNT包含一次；如自行前往可取消", now);
      UpsertFee(context, schoolId, "宿务机场送机", 1000m, PhpCurrencyId, "可选，不在官方TOTAL AMOUNT内", now);
      UpsertFee(context, schoolId, "走读午餐", 6000m, PhpCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "额外ESL一对一", 150m, UsdCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "额外ESL团体课", 120m, UsdCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "ESL团体课转一对一", 100m, UsdCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "额外Special一对一", 200m, UsdCurrencyId, "可选；每4周；Special含IELTS、TOEIC等非ESL课程", now);
      UpsertFee(context, schoolId, "额外Special团体课", 150m, UsdCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "Special团体课转一对一", 130m, UsdCurrencyId, "可选；每4周", now);
      UpsertFee(context, schoolId, "Guardian Service", 450m, UsdCurrencyId, "独立可选项目；每4周；不能与免费晚间托管混为一项", now);
      UpsertFee(context, schoolId, "School Management for International Students", 2100m, UsdCurrencyId, "独立可选项目；每4周；不能与Guardian Service或免费晚间托管混为一项", now);
      UpsertFee(context, schoolId, "ECC（超过6个月）", 1000m, PhpCurrencyId, "条件性参考；普通1–24周报价不自动加入", now);
      UpsertFee(context, schoolId, "CRTV（超过6个月）", 2000m, PhpCurrencyId, "条件性参考；普通1–24周报价不自动加入", now);
      UpsertFee(context, schoolId, "Annual Report", 500m, PhpCurrencyId, "条件性参考；11月前入境并居留至次年1月以后时可能适用，须学校确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedAnjPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == AnjSchoolId ||
        x.Name == AnjSchoolName ||
        x.Name == LegacyAnjSchoolName ||
        x.Name == "A&J");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = AnjSchoolId,
          Name = AnjSchoolName,
          CreatedDate = new DateTime(2008, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = AnjSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2008, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "A&J ECO Campus 2026年费用；普通课程仅按4/8/12/16/20/24周成比例报价；2027暂沿用2026价格并须待学校确认";

      UpsertLesson(context, schoolId, "Eco Relax Lite", 4, 650m, "3节一对一课程 + 1次可选词汇测试 + 1节可选课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Eco Relax Plus", 4, 750m, "3节一对一课程 + 2节团体课 + 前4周强制词汇测试 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Eco Hub（Speaking Accelerator / Work Booster / Navigator）", 4, 850m, "4节一对一课程 + 2节团体课 + 前4周强制词汇测试 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Eco Sparta", 4, 1150m, "6节一对一课程 + 1次强制词汇测试 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Test Course（IELTS / TOEIC / TOEFL / PTE）", 4, 950m, "4节一对一课程 + 2节团体课 + 前4周强制词汇测试 + 1节选修课程 + 月考", now, lessonNote);
      UpsertLesson(context, schoolId, "Junior ESL（7–15岁）", 4, 1300m, "4节一对一课程 + 2节团体课 + 强制词汇测试 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Junior Lite（4–6岁）", 4, 900m, "3节一对一课程 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "Junior Test Course（12–16岁，IELTS / TOEIC / TOEFL）", 4, 1350m, "4节一对一课程 + 2节团体课 + 强制词汇测试 + 1节选修课程", now, lessonNote);
      UpsertLesson(context, schoolId, "TOEIC保分班", 12, 2850m, "4节一对一课程 + 2节团体课 + 强制词汇测试 + 每天模拟测试", now, "固定12周；保证条件、入学分数和出勤要求须向学校确认");
      UpsertLesson(context, schoolId, "TOEIC保分班", 16, 3800m, "4节一对一课程 + 2节团体课 + 强制词汇测试 + 每天模拟测试", now, "固定16周；保证条件、入学分数和出勤要求须向学校确认");
      UpsertLesson(context, schoolId, "IELTS保分班", 12, 3150m, "5节一对一课程 + 2节团体课 + 强制词汇测试 + 周考", now, "固定12周；保证条件、入学分数和出勤要求须向学校确认");
      UpsertLesson(context, schoolId, "IELTS保分班", 20, 5250m, "5节一对一课程 + 2节团体课 + 强制词汇测试 + 周考", now, "固定20周；保证条件、入学分数和出勤要求须向学校确认");
      UpsertLesson(context, schoolId, "IELTS保分班", 24, 6300m, "5节一对一课程 + 2节团体课 + 强制词汇测试 + 周考", now, "固定24周；保证条件、入学分数和出勤要求须向学校确认");

      UpsertRoom(context, schoolId, "单人房（Deluxe）", 4, 1450m, "每人价格；水电费预估每4周2,500比索；住宿押金3,000比索", now);
      UpsertRoom(context, schoolId, "双人房（Deluxe）", 4, 950m, "每人价格；水电费预估每4周2,500比索；住宿押金3,000比索", now);
      UpsertRoom(context, schoolId, "三人房（Deluxe）", 4, 800m, "每人价格；水电费预估每4周2,500比索；住宿押金3,000比索", now);
      UpsertRoom(context, schoolId, "单人房（Pre）", 4, 1650m, "每人价格；水电费预估每4周3,500比索；住宿押金5,000比索", now);
      UpsertRoom(context, schoolId, "双人房（Pre）", 4, 1150m, "每人价格；水电费预估每4周3,500比索；住宿押金5,000比索", now);
      UpsertRoom(context, schoolId, "套房（Pre，1–2人）", 4, 2100m, "整间总价；可住1–2人，限同性；空调、浴缸、吹风机；水电费预估每4周4,000比索", now);
      UpsertRoom(context, schoolId, "单人房（Pre Studio）", 4, 1650m, "每人价格；水电费预估每4周3,500比索；住宿押金5,000比索", now);
      UpsertRoom(context, schoolId, "双人房（Pre Studio）", 4, 1150m, "每人价格；水电费预估每4周3,500比索；住宿押金5,000比索", now);
      UpsertRoom(context, schoolId, "三人入住（Pre Studio）", 4, 3700m, "三人共同入住的整间总价；多人报价相同房型与日期只计一次", now);
      UpsertRoom(context, schoolId, "四人入住（Pre Studio）", 4, 4600m, "四人共同入住的整间总价；多人报价相同房型与日期只计一次", now);
      UpsertRoom(context, schoolId, "单人房（别墅）", 4, 2300m, "每人价格；水电费预估每4周3,500比索；住宿押金5,000比索", now);
      UpsertRoom(context, schoolId, "独栋别墅双人入住", 4, 2700m, "双人独享整栋别墅的整间总价；多人报价相同房型与日期只计一次", now);
      UpsertRoom(context, schoolId, "独栋别墅三人入住", 4, 3700m, "三人独享整栋别墅的整间总价；多人报价相同房型与日期只计一次", now);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "每位学生一次性100美元；通过思达报名免收", now);
      UpsertFee(context, schoolId, "思达95折", 0m, UsdCurrencyId, "先扣除A&J符合条件的固定优惠，再对剩余课程费和住宿费打95折；本项为比例规则，不是固定金额", now);
      UpsertFee(context, schoolId, "旺季附加费", 40m, UsdCurrencyId, "2026/06/28–08/22按每名学生实际重叠学习周每周40美元，同一周课程与住宿只计一次，不参与优惠", now);
      UpsertFee(context, schoolId, "2027旺季附加费", 60m, UsdCurrencyId, "2027/06/27–08/22按每名学生实际重叠学习周每周60美元，同一周课程与住宿只计一次，不参与任何优惠", now);
      UpsertFee(context, schoolId, "A&J新生常规优惠", 0m, UsdCurrencyId, "按入学日和累计课程周自动匹配：2026年7月、8–11月、12月至2027年2月各有不同4/8/12/16/20/24周固定档；详见公开报价页", now);
      UpsertFee(context, schoolId, "A&J生日优惠", 100m, UsdCurrencyId, "新生报名至少4周并提交生日证明；报名日须不早于2025/12/15；2026按季度出生日期尾数，2027起生日月份须与入学月份相同", now);
      UpsertFee(context, schoolId, "A&J淡季优惠", 100m, UsdCurrencyId, "2026/08/23–2027/01/09每完整4课程周减100美元；2027/03/01–06/20每完整4课程周减300美元；按入学日适用", now);
      UpsertFee(context, schoolId, "A&J续课优惠", 0m, UsdCurrencyId, "与新生优惠互斥；2026/07/01–2027/02/28按4/8/12/16/20/24周减50/100/200/300/400/500美元；2027/03/01–06/20减300/600/900/1200/1500/1800美元", now);
      UpsertFee(context, schoolId, "SSP特殊学习许可证", 7800m, PhpCurrencyId, "移民局收取，通常有效6个月；更换学校需要重新办理", now);
      UpsertFee(context, schoolId, "SSP-E Card", 4500m, PhpCurrencyId, "入学时与SSP同时办理，只收一次", now);
      UpsertFee(context, schoolId, "ACR-I Card外国人身份证", 4000m, PhpCurrencyId, "按完整停留日期预估；第一次需要续签时办理一次", now);
      UpsertFee(context, schoolId, "水电费（Deluxe）", 2500m, PhpCurrencyId, "每4住宿周预估；超出预计用量另收25比索/千瓦时", now);
      UpsertFee(context, schoolId, "水电费（Premium及Villa）", 3500m, PhpCurrencyId, "每4住宿周预估；超出预计用量另收25比索/千瓦时", now);
      UpsertFee(context, schoolId, "水电费（Suite）", 4000m, PhpCurrencyId, "每4住宿周预估；超出预计用量另收25比索/千瓦时", now);
      UpsertFee(context, schoolId, "签证续签", 4940m, PhpCurrencyId, "默认59天旅游签证，也可选择30天；之后每增加30天按4,940比索预估", now);
      UpsertFee(context, schoolId, "教材费", 1500m, PhpCurrencyId, "每4课程周预估；不同课程所需教材不同，以实际购买为准", now);
      UpsertFee(context, schoolId, "学生证", 200m, PhpCurrencyId, "一次性费用", now);
      UpsertFee(context, schoolId, "马尼拉机场接机", 3000m, PhpCurrencyId, "可选；指定周日固定时间团体接机", now);
      UpsertFee(context, schoolId, "克拉克机场接机", 3000m, PhpCurrencyId, "可选；指定周日固定时间团体接机", now);
      UpsertFee(context, schoolId, "住宿押金（Deluxe）", 3000m, PhpCurrencyId, "每人一次；无损坏及额外扣费时按校规退还，不计入学杂费合计", now);
      UpsertFee(context, schoolId, "住宿押金（Premium、Suite及Villa）", 5000m, PhpCurrencyId, "每人或每间一次；整间总价房按房间计收；无损坏及额外扣费时按校规退还", now);
      UpsertFee(context, schoolId, "洗衣加烘干", 150m, PhpCurrencyId, "每7公斤每次；按实际使用支付，不计入预估合计", now);
      UpsertFee(context, schoolId, "只洗或只烘", 100m, PhpCurrencyId, "每7公斤每次；按实际使用支付，不计入预估合计", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedEgPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == EgSchoolId ||
        x.Name == EgSchoolName ||
        x.Name == LegacyEgSchoolName ||
        x.Name == EgFullSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = EgSchoolId,
          Name = EgSchoolName,
          CreatedDate = new DateTime(2013, 4, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = EgSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2013, 4, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string egLessonNote = "EG Academy 2025年USD价目表参考；所列价格为4周课程费，注册费USD100和住宿费另计，最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "ESL 4", 4, 910m, "4节菲教一对一 + 1节外教团体课 + 1节菲教团体课，适合预算优先和基础口语提升", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL 6", 4, 1190m, "6节菲教一对一 + 1节外教团体课 + 1节菲教团体课，适合短期强化输出", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL Native Plus", 4, 1290m, "ESL搭配Native课程，适合发音、自然表达和外教互动", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL Native Complete", 4, 1530m, "Native比例更高，适合重视欧美表达和口语反馈的学生", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Pre-IELTS", 4, 1090m, "雅思入门方向，适合还需要先补英语基础的人", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS + Native", 4, 1290m, "雅思备考搭配Native课程，需确认目标分和模考安排", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS Score Guarantee", 4, 1340m, "雅思保证班方向，通常需按保证班周数和入学门槛确认", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "TOEIC + Native", 4, 1290m, "多益与Native表达训练，适合求职或升学需求", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "TOEFL + Native", 4, 1290m, "托福与Native表达训练，适合北美升学或考试目标", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Business + Native", 4, 1290m, "商务英语与Native沟通训练，适合职场表达、会议和面试", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Golf + ESL", 4, 1290m, "英语课程搭配高尔夫练习，适合Clark特色体验", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Golf Special", 4, 1800m, "高尔夫课时更重的组合方向，需同步确认球场和教练安排", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior ESL", 4, 1120m, "青少年ESL，需确认年龄、监护与家庭同行规则", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior Native", 4, 1350m, "青少年Native课程，适合重视发音和外教互动的家庭", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior IELTS", 4, 1290m, "青少年雅思方向，需确认基础、目标分和学习强度", now, egLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Guardian ESL", 4, 720m, "家长陪读课程，适合亲子同行时一起学习", now, egLessonNote, UsdCurrencyId);

      RemoveRoom(context, schoolId, "一人房", 4);
      RemoveRoom(context, schoolId, "二人房", 4);
      RemoveRoom(context, schoolId, "四人房", 4);
      RemoveRoom(context, schoolId, "家庭三人房", 4);
      RemoveRoom(context, schoolId, "特别四人房", 4);
      RemoveRoom(context, schoolId, "特别五人房", 4);
      RemoveRoom(context, schoolId, "特别六人房", 4);

      UpsertRoom(context, schoolId, "宿舍1&2-单人间", 4, 950m, "宿舍1或2的4周单人间住宿费，热门档期需提前确认", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍1&2-双人间", 4, 730m, "宿舍1或2的4周双人间住宿费，兼顾预算和舒适度", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍1&2-三人间", 4, 630m, "宿舍1或2的4周三人间住宿费，仅限家庭", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍1&2-四人间", 4, 530m, "宿舍1或2的4周四人间住宿费，默认低预算估算房型", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍3-单人间", 4, 1150m, "宿舍3的4周单人间住宿费，热门档期需提前确认", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍3-双人间", 4, 930m, "宿舍3的4周双人间住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍3-三人间", 4, 830m, "宿舍3的4周三人间住宿费，仅限家庭", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "宿舍3-四人间", 4, 730m, "宿舍3的4周四人间住宿费", now, UsdCurrencyId);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "前期支付费用；EG Academy 2025年USD价目表列为USD100", now);
      UpsertFee(context, schoolId, "教材费（4周）", 2000m, PhpCurrencyId, "到校支付费用；官网价目表4周参考，按课程和实际教材调整", now);
      UpsertFee(context, schoolId, "School ID", 200m, PhpCurrencyId, "到校支付费用；学生证参考", now);
      UpsertFee(context, schoolId, "宿舍保证金", 5000m, PhpCurrencyId, "到校支付费用；退房检查后按学校规则退还，家庭方向通常需另行确认", now);
      UpsertFee(context, schoolId, "Clark / Mabalacat接机", 1000m, PhpCurrencyId, "到校支付费用；官网价目表个人接机参考", now);
      UpsertFee(context, schoolId, "马尼拉接机", 5000m, PhpCurrencyId, "到校支付费用；官网价目表个人接机参考，家庭接机通常PHP6,000", now);
      UpsertFee(context, schoolId, "家庭接机（Clark）", 1500m, PhpCurrencyId, "到校支付费用；官网价目表家庭接机参考，4人以上每增加1人加PHP200", now);
      UpsertFee(context, schoolId, "SSP", 6800m, PhpCurrencyId, "到校支付费用；特别学习许可参考，有效规则以学校现场为准", now);
      UpsertFee(context, schoolId, "SSP E-Card", 3500m, PhpCurrencyId, "到校支付费用；与SSP相关的E-Card费用参考", now);
      UpsertFee(context, schoolId, "ACR I-Card", 4000m, PhpCurrencyId, "到校支付费用；长期学习或延签时通常需要", now);
      UpsertFee(context, schoolId, "ECC Clearance", 2000m, PhpCurrencyId, "到校支付费用；长期停留离境清关费用参考", now);
      UpsertFee(context, schoolId, "签证延签8周", 3830m, PhpCurrencyId, "到校支付费用；官网价目表8周延签参考", now);
      UpsertFee(context, schoolId, "签证延签12周", 8830m, PhpCurrencyId, "到校支付费用；官网价目表12周延签参考", now);
      UpsertFee(context, schoolId, "签证延签16周", 12360m, PhpCurrencyId, "到校支付费用；官网价目表16周延签参考", now);
      UpsertFee(context, schoolId, "签证延签20周", 15890m, PhpCurrencyId, "到校支付费用；官网价目表20周延签参考", now);
      UpsertFee(context, schoolId, "签证延签24周", 19420m, PhpCurrencyId, "到校支付费用；官网价目表24周延签参考", now);
      UpsertFee(context, schoolId, "Golf追加课（每周5次）", 10000m, PhpCurrencyId, "到校支付费用；EG Golf官方页列出每周5次课程参考", now);
      UpsertFee(context, schoolId, "Golf追加课（每周3次）", 6000m, PhpCurrencyId, "到校支付费用；EG Golf官方页列出每周3次课程参考", now);
      UpsertFee(context, schoolId, "Golf练习球", 60m, PhpCurrencyId, "到校支付费用；EG Golf官方页列出50颗球一盒参考", now);
      UpsertFee(context, schoolId, "Golf月票（EG学生）", 4500m, PhpCurrencyId, "到校支付费用；EG Golf官方页列出EG学生月票参考", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedWePricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == WeSchoolId ||
        x.Name == WeSchoolName ||
        x.Name == LegacyWeSchoolName ||
        x.Name == WeShortSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = WeSchoolId,
          Name = WeSchoolName,
          CreatedDate = new DateTime(2016, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = WeSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2016, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string weLessonNote = "WE Academy 2026年价目表；所列为4周USD课程费，注册费USD100和住宿费另计，其他周数以学校正式报价为准";

      RemoveLesson(context, schoolId, "ESL Course", 4);
      RemoveLesson(context, schoolId, "Native Mix 1 Class", 4);
      RemoveLesson(context, schoolId, "Native Mix 2 Classes", 4);
      RemoveLesson(context, schoolId, "Native Mix 3 Classes", 4);
      RemoveLesson(context, schoolId, "Junior ESL Course", 4);
      RemoveLesson(context, schoolId, "Junior ESL Native Course", 4);
      RemoveLesson(context, schoolId, "Guardian ESL Course", 4);
      RemoveLesson(context, schoolId, "WE Kindergarten", 4);
      RemoveLesson(context, schoolId, "Solo Junior High Support", 4);
      RemoveLesson(context, schoolId, "English + Golf Practice Course", 4);
      RemoveLesson(context, schoolId, "English + Golf Round Course", 4);
      RemoveLesson(context, schoolId, "Swimming Lessons", 4);

      UpsertLesson(context, schoolId, "ESL 3（监护人）", 4, 650m, "3节菲教一对一；仅限监护人", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL 4", 4, 750m, "4节菲教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL 5", 4, 850m, "5节菲教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL 6", 4, 950m, "6节菲教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "NATIVE MIX LIGHT", 4, 900m, "3节菲教一对一 + 1节外教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "NATIVE MIX GENERAL", 4, 1100m, "3节菲教一对一 + 2节外教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "NATIVE MIX INTENSIVE", 4, 1300m, "3节菲教一对一 + 3节外教一对一 + 2节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "TOEIC / 托业", 4, 1050m, "6节外教一对一 + 1节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "TOEFL / 托福", 4, 1050m, "6节外教一对一 + 1节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS / 雅思", 4, 1050m, "6节外教一对一 + 1节菲教小组课 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior ESL", 4, 950m, "5节菲教一对一 + 1节菲教小组课", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior Native ESL", 4, 1250m, "3节菲教一对一 + 1节菲教小组课 + 2节外教一对一", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Kinder ESL", 4, 1150m, "8节菲教团体课", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL + GOLF", 4, 1100m, "3节菲教一对一 + 1节高尔夫 + 1节选修", now, weLessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL + GOLF & ROUND", 4, 1700m, "3节菲教一对一 + 1节高尔夫 + 1节选修 + 每周1次实地课程", now, weLessonNote, UsdCurrencyId);

      RemoveRoom(context, schoolId, "Campus Dormitory / 校内宿舍", 4);
      RemoveRoom(context, schoolId, "Family Room / 家庭房", 4);
      RemoveRoom(context, schoolId, "New Residence / 新宿舍", 4);
      RemoveRoom(context, schoolId, "Accommodation To Confirm", 4);

      UpsertRoom(context, schoolId, "单人间", 4, 1100m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "双人间", 4, 850m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "三人间", 4, 750m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "四人间", 4, 650m, "WE Academy 2026年价目表4周住宿费；普通房型中最低预算选项", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "公寓单人间（1人入住）", 4, 1700m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "公寓单人间（2人入住）", 4, 1150m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "公寓双人间（2人入住）", 4, 1400m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "公寓双人间（3人入住）", 4, 1000m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "公寓双人间（4人入住）", 4, 850m, "WE Academy 2026年价目表4周住宿费", now, UsdCurrencyId);

      UpsertFee(context, schoolId, "Registration Fee", 100m, UsdCurrencyId, "前期支付费用；WE Academy 2026年价目表注册费USD100", now);
      UpsertFee(context, schoolId, "SSP / SSP E-Card", 0m, PhpCurrencyId, "到校支付费用；菲律宾特别学习许可及相关卡费，按周数和学校规则确认", now);
      UpsertFee(context, schoolId, "Textbook / Materials", 0m, PhpCurrencyId, "到校支付费用；按课程、级别和实际教材收取", now);
      UpsertFee(context, schoolId, "Dormitory Deposit / Utilities", 0m, PhpCurrencyId, "到校支付费用；住宿押金、水电、维护或清洁费用需按房型和周数确认", now);
      UpsertFee(context, schoolId, "Golf Private Class", 750m, PhpCurrencyId, "官网Golf页公开：Private Class 1人 PHP750/次", now);
      UpsertFee(context, schoolId, "Swimming Private Class", 700m, PhpCurrencyId, "官网Swimming页公开：Private Class 1人 PHP700/次", now);
      UpsertFee(context, schoolId, "Swimming Small Group", 600m, PhpCurrencyId, "官网Swimming页公开：Small Group PHP600/次", now);
      UpsertFee(context, schoolId, "Swimming Big Group", 500m, PhpCurrencyId, "官网Swimming页公开：3-5人 Big Group PHP500/次", now);
      UpsertFee(context, schoolId, "Green / Caddie / Cart Fees", 0m, PhpCurrencyId, "Golf Round Course的green fee、caddie fee和cart rental现场另付", now);
      UpsertFee(context, schoolId, "Pickup / Activities", 0m, PhpCurrencyId, "Clark或Manila接机、周末活动与亲子外出按当期安排确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedHelpPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == HelpSchoolId ||
        x.Name == HelpSchoolName ||
        x.Name == LegacyHelpSchoolName ||
        x.Name == HelpClarkSchoolName ||
        x.Name == "HELP Clark Campus" ||
        x.Name == "HELP English Academy");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = HelpSchoolId,
          Name = HelpSchoolName,
          CreatedDate = new DateTime(2011, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = HelpSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2011, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string helpLessonNote = "HELP Clark 2026年价目表4周USD课程费参考；最终以学校正式报价为准";

      RemoveLesson(context, schoolId, "Family Program", 4);
      RemoveLesson(context, schoolId, "IELTS / TOEIC Basic", 4);
      RemoveLesson(context, schoolId, "IELTS / TOEIC Intermediate", 4);
      RemoveLesson(context, schoolId, "IELTS / TOEIC Advanced", 4);

      UpsertLesson(context, schoolId, "ESL", 4, 900m, "每日4节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习；每4周一次月考", now, helpLessonNote);
      UpsertLesson(context, schoolId, "ESL Intensive", 4, 1050m, "每日5节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习；每4周一次月考", now, helpLessonNote);
      UpsertLesson(context, schoolId, "Business English", 4, 1050m, "每日5节一对一 + 2节大团体 + 1节词汇考试 + 晚自习", now, helpLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Basic & Intermediate", 4, 1050m, "每日4节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习", now, helpLessonNote);
      UpsertLesson(context, schoolId, "TOEIC Advanced", 4, 1150m, "每日4节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习", now, helpLessonNote);
      UpsertLesson(context, schoolId, "IELTS Basic & Intermediate", 4, 1050m, "每日4节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习；每4周一次模拟考，5分以上每2周一次，周四考试", now, helpLessonNote);
      UpsertLesson(context, schoolId, "IELTS Advanced", 4, 1150m, "每日4节一对一 + 2节小团体 + 2节大团体 + 1节词汇考试 + 晚自习；每4周一次模拟考，5分以上每2周一次，周四考试", now, helpLessonNote);
      UpsertLesson(context, schoolId, "Family Camp - Guardian / 监护人", 4, 1000m, "每日5节一对一；家长最多可转让3节课", now, helpLessonNote);
      UpsertLesson(context, schoolId, "Family Camp - Kindergarten / 幼儿园", 4, 1000m, "每日08:30-14:00；GIS", now, helpLessonNote);
      UpsertLesson(context, schoolId, "Family Camp - Kid 1", 4, 1000m, "每日5节一对一；满7岁以上", now, helpLessonNote);
      UpsertLesson(context, schoolId, "Family Camp - Kid 2", 4, 1400m, "每日4节一对一 + 2节小团体课 + 2节活动课 + 2节晚课；满10岁以上", now, helpLessonNote);

      UpsertRoom(context, schoolId, "Quadra Room / 四人房", 4, 600m, "4周宿舍费；官方说明含校内餐食和饮用水", now);
      UpsertRoom(context, schoolId, "Triple Room / 三人房", 4, 680m, "4周宿舍费；空房需按入学日确认", now);
      UpsertRoom(context, schoolId, "Double Room / 双人房", 4, 780m, "4周宿舍费；适合朋友同行或兼顾舒适度", now);
      UpsertRoom(context, schoolId, "Single Room / 单人房", 4, 1030m, "4周宿舍费；隐私最好，热门档期需提前确认", now);

      UpsertFee(context, schoolId, "Registration Fee", 100m, UsdCurrencyId, "前期支付费用；HELP Clark 2026年价目表注册费", now);
      UpsertFee(context, schoolId, "Deposit", 3000m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周参考，退房后按罚款、损坏、电费或超额洗衣扣除后退还", now);
      UpsertFee(context, schoolId, "Visa Extension / 4 weeks", 0m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周参考，6周及以上会产生延签费用", now);
      UpsertFee(context, schoolId, "SSP", 7800m, PhpCurrencyId, "到校支付费用；特别学习许可，Clark当地费用表参考", now);
      UpsertFee(context, schoolId, "Water", 600m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周水费参考", now);
      UpsertFee(context, schoolId, "Electricity Deposit", 1000m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周用电押金参考，按学校规则扣除", now);
      UpsertFee(context, schoolId, "Maintenance", 1000m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周维护费参考", now);
      UpsertFee(context, schoolId, "Laundry", 1000m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周洗衣参考，超过16kg另收PHP35/kg", now);
      UpsertFee(context, schoolId, "ACR I-Card / 4 weeks", 0m, PhpCurrencyId, "到校支付费用；4周参考为0，长期学习或延签时通常需要", now);
      UpsertFee(context, schoolId, "E I Card / SSP E-Card", 4500m, PhpCurrencyId, "到校支付费用；Clark当地费用表列示项目", now);
      UpsertFee(context, schoolId, "Learning Materials", 1700m, PhpCurrencyId, "到校支付费用；Clark当地费用表4周教材/学习材料参考", now);
      UpsertFee(context, schoolId, "ID", 200m, PhpCurrencyId, "到校支付费用；学生证办理参考", now);
      UpsertFee(context, schoolId, "Local Fee Total / 4 weeks", 20800m, PhpCurrencyId, "到校支付费用；HELP Clark官方当地费用表4周总额", now);
      UpsertFee(context, schoolId, "CRTV", 1410m, PhpCurrencyId, "到校支付费用；长期停留许可参考，适用于超过6个月停留时按规则确认", now);
      UpsertFee(context, schoolId, "ECC", 500m, PhpCurrencyId, "到校支付费用；离境清关参考，适用条件需按停留时间确认", now);
      UpsertFee(context, schoolId, "Airport Pickup", 0m, PhpCurrencyId, "到校支付费用；按Clark或Manila机场、指定接机日和学校LOA确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedAelcPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == AelcSchoolId ||
        x.Name == AelcSchoolName ||
        x.Name == LegacyAelcSchoolName ||
        x.Name == AelcFullSchoolName ||
        x.Name == "AELC");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = AelcSchoolId,
          Name = AelcSchoolName,
          CreatedDate = new DateTime(2007, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = AelcSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2007, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string aelcLessonNote = "AELC公开学校资料页历史4周USD课程住宿套餐参考；AELC旧官方域名目前无法解析，当前招生、校区、房型和最新报价必须以学校回函确认";

      UpsertLesson(context, schoolId, "Center 1 LITE / 2人房基准套餐", 4, 1288m, "4周课程住宿参考；Native与菲律宾老师混合课表", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 ESL / 2人房基准套餐", 4, 1486m, "4周课程住宿参考；综合ESL与Native课搭配", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 Semi Intensive / 2人房基准套餐", 4, 1535m, "4周课程住宿参考；ESL或Business方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 TOEIC一般 / 2人房基准套餐", 4, 1387m, "4周课程住宿参考；TOEIC考试方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 TOEIC 800+ / 2人房基准套餐", 4, 1486m, "4周课程住宿参考；LC/RC 800 + Speaking Lv.6方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 TOEIC 900+ / 2人房基准套餐", 4, 1486m, "4周课程住宿参考；LC/RC 900 + Speaking Lv.7方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 AELC Intensive A / 2人房基准套餐", 4, 1682m, "4周课程住宿参考；Native课比例更高", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 1 AELC Intensive B / 2人房基准套餐", 4, 1865m, "4周课程住宿参考；更高Native一对一强度", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 LITE / 4人房基准套餐", 4, 1292m, "4周课程住宿参考；亲子或长期规划校区方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 ESL / 4人房基准套餐", 4, 1490m, "4周课程住宿参考；综合ESL", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 Semi Intensive / 4人房基准套餐", 4, 1540m, "4周课程住宿参考；ESL或Business方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 IELTS 5.5/6.0 / 4人房基准套餐", 4, 1490m, "4周课程住宿参考；需确认保证班门槛", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 IELTS 6.5/7.0 / 4人房基准套餐", 4, 1637m, "4周课程住宿参考；高分目标需确认入学分数", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 Intensive A / 4人房基准套餐", 4, 1688m, "4周课程住宿参考；Native强化方向", now, aelcLessonNote);
      UpsertLesson(context, schoolId, "Center 2 Intensive B / 4人房基准套餐", 4, 1871m, "4周课程住宿参考；Native比例更高，价格需复核", now, aelcLessonNote);

      UpsertRoom(context, schoolId, "基准多人房已含", 4, 0m, "Center 1为2人房基准，Center 2为4人房基准；报价时需按校区选择房型", now);
      UpsertRoom(context, schoolId, "Center 1 单人房加价", 4, 198m, "多数Center 1课程单人房与2人房差额约USD198-203，正式以学校报价为准", now);
      UpsertRoom(context, schoolId, "Center 2 三人房加价", 4, 99m, "多数Center 2课程三人房与4人房差额约USD99-102，正式以学校报价为准", now);
      UpsertRoom(context, schoolId, "Center 2 双人房加价", 4, 198m, "多数Center 2课程双人房与4人房差额约USD198-204，正式以学校报价为准", now);

      UpsertFee(context, schoolId, "Registration Fee", 100m, UsdCurrencyId, "前期支付费用；公开资料页列出入学金USD100，不退还", now);
      UpsertFee(context, schoolId, "SSP", 6000m, PhpCurrencyId, "到校支付费用；Special Study Permit公开资料参考", now);
      UpsertFee(context, schoolId, "ACR I-Card", 3000m, PhpCurrencyId, "到校支付费用；长期停留或延签时通常需要，规则以学校和菲律宾当地政策为准", now);
      UpsertFee(context, schoolId, "Visa Extension / 4 weeks", 0m, PhpCurrencyId, "到校支付费用；公开资料页列出4周以内为PHP0", now);
      UpsertFee(context, schoolId, "Visa Extension / 8 weeks", 3630m, PhpCurrencyId, "到校支付费用；公开资料页8周参考", now);
      UpsertFee(context, schoolId, "Visa Extension / 12 weeks", 8530m, PhpCurrencyId, "到校支付费用；公开资料页12周参考", now);
      UpsertFee(context, schoolId, "Visa Extension / 16 weeks", 11660m, PhpCurrencyId, "到校支付费用；公开资料页16周参考", now);
      UpsertFee(context, schoolId, "Visa Extension / 20 weeks", 14790m, PhpCurrencyId, "到校支付费用；公开资料页20周参考", now);
      UpsertFee(context, schoolId, "Visa Extension / 24 weeks", 17920m, PhpCurrencyId, "到校支付费用；公开资料页24周参考", now);
      UpsertFee(context, schoolId, "Textbook / Materials", 0m, PhpCurrencyId, "到校支付费用；公开资料页列出PHP250-400/本，按课程和实际教材确认", now);
      UpsertFee(context, schoolId, "Electricity", 15m, PhpCurrencyId, "到校支付费用；公开资料页列出PHP15/kWh，按用量支付", now);
      UpsertFee(context, schoolId, "Student Management Fee", 0m, PhpCurrencyId, "到校支付费用；公开资料页列出约PHP375-500/周，按房型和学校规则确认", now);
      UpsertFee(context, schoolId, "Dormitory Deposit", 3000m, PhpCurrencyId, "到校支付费用；退房检查后按损坏或欠费扣除后退还", now);
      UpsertFee(context, schoolId, "Airport Pickup", 0m, PhpCurrencyId, "到校支付费用；Clark或Manila机场、指定接机日和同行人数需当期确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedEnderunPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == EnderunSchoolId ||
        x.Name == EnderunSchoolName ||
        x.Name == LegacyEnderunSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = EnderunSchoolId,
          Name = EnderunSchoolName,
          CreatedDate = new DateTime(2005, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = EnderunSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2005, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string enderunLessonNote = "Enderun Extension官网英语项目PHP费用参考；General/Business按月费，Academic为4个月项目，IELTS为30小时线上密集课程，最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "General English 1-2 Months", 4, 40000m, "月费；BLP混合学习，适合日常英语和社交表达", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "General English 3-5 Months", 4, 30000m, "月费；较长报名周期月费降低", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "General English 6-8 Months", 4, 25000m, "月费；适合中长期城市英语补强", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "General English 9-12 Months", 4, 20000m, "月费；长期报名月费参考", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English 1-2 Months", 4, 40000m, "月费；商务沟通、邮件、跨文化和演示表达", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English 3-5 Months", 4, 30000m, "月费；适合职场英语持续训练", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English 6-8 Months", 4, 25000m, "月费；适合企业或成人中长期目标", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English 9-12 Months", 4, 20000m, "月费；长期报名月费参考", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Academic English 4-Month Program", 16, 120000m, "4个月项目；适合大学或研究生学习准备", now, enderunLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "IELTS Test Preparation 30 Hours", 4, 6499m, "30小时线上密集雅思备考，需按当期开课日期确认", now, enderunLessonNote, PhpCurrencyId);

      UpsertRoom(context, schoolId, "住宿自理", 4, 0m, "Enderun Extension不是传统寄宿制ESL学校；酒店、公寓或亲友住宿需另行安排", now, PhpCurrencyId);

      UpsertFee(context, schoolId, "Book Fee参考低值", 6000m, PhpCurrencyId, "官网说明Book fee通常不包含在课程费内，约PHP6,000-8,700，按课程确认", now);
      UpsertFee(context, schoolId, "Book Fee参考高值", 8700m, PhpCurrencyId, "官网说明Book fee通常不包含在课程费内，约PHP6,000-8,700，按课程确认", now);
      UpsertFee(context, schoolId, "One-on-One Top-Up 1-2 Months", 1400m, PhpCurrencyId, "额外一对一课每小时参考；官网Top-Up Packages页面", now);
      UpsertFee(context, schoolId, "One-on-One Top-Up 3-5 Months", 1200m, PhpCurrencyId, "额外一对一课每小时参考；官网Top-Up Packages页面", now);
      UpsertFee(context, schoolId, "One-on-One Top-Up 6-8 Months", 1000m, PhpCurrencyId, "额外一对一课每小时参考；官网Top-Up Packages页面", now);
      UpsertFee(context, schoolId, "One-on-One Top-Up 9-12 Months", 850m, PhpCurrencyId, "额外一对一课每小时参考；官网Top-Up Packages页面", now);
      UpsertFee(context, schoolId, "SSP / Visa Review", 0m, PhpCurrencyId, "官网FAQ说明入学后由Visa Team按护照和签证状态判断是否需要SSP，金额需当期确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedAmericanEnglishPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == AmericanEnglishSchoolId ||
        x.Name == AmericanEnglishSchoolName ||
        x.Name == LegacyAmericanEnglishSchoolName ||
        x.Name == "American English Skills Development Center Inc." ||
        x.Name == "American English");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = AmericanEnglishSchoolId,
          Name = AmericanEnglishSchoolName,
          CreatedDate = new DateTime(2006, 3, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = AmericanEnglishSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2006, 3, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string americanEnglishLessonNote = "American English官网PHP费用参考；课程按团体课、一对一、40小时项目或企业定制区分，最终以学校正式报价为准";

      UpsertLesson(context, schoolId, "Online Business Conversational English 40 Hours", 4, 14800m, "40小时线上团体课；最大10人，需确认当期开班", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Basic Conversational English Low", 4, 19700m, "官网Programs页公开Basic Conversational English价格区间低值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Basic Conversational English High", 4, 29500m, "官网Programs页公开Basic Conversational English价格区间高值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business Conversational English Low", 4, 19700m, "官网公开Business Conversational English团体课价格区间低值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business Conversational English High", 4, 48000m, "官网公开Business Conversational English团体课价格区间高值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Assertive Communication Low", 4, 19700m, "官网公开Assertive Communication团体课价格区间低值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Assertive Communication High", 4, 48000m, "官网公开Assertive Communication团体课价格区间高值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Excellence in English Communication Low", 4, 12800m, "官网公开一对一Excellence in English Communication价格区间低值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Excellence in English Communication High", 4, 98800m, "官网公开一对一Excellence in English Communication价格区间高值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Excellence in Business Writing Low", 4, 12800m, "官网公开Excellence in Business Writing价格区间低值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Excellence in Business Writing High", 4, 98800m, "官网公开Excellence in Business Writing价格区间高值", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English One-on-One 40 Hours", 4, 48000m, "官网Business English产品页公开40小时一对一起价参考", now, americanEnglishLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English One-on-One 120 Hours", 12, 155904m, "官网Business English产品页公开120小时高值参考", now, americanEnglishLessonNote, PhpCurrencyId);

      UpsertRoom(context, schoolId, "住宿自理", 4, 0m, "American English不是传统寄宿制ESL学校；酒店、公寓或亲友住宿需另行安排", now, PhpCurrencyId);

      UpsertFee(context, schoolId, "Pre-assessment / Needs Assessment", 0m, PhpCurrencyId, "入学前或企业培训前的英语水平/需求评估，费用和形式需按课程确认", now);
      UpsertFee(context, schoolId, "教材 / 课程资料", 0m, PhpCurrencyId, "按实际课程、小时数和定制内容确认", now);
      UpsertFee(context, schoolId, "Corporate Training Quote", 0m, PhpCurrencyId, "企业课程需先做Training Needs Analysis，再按人数、模块和交付方式报价", now);
      UpsertFee(context, schoolId, "住宿 / 餐食 / 通勤", 0m, PhpCurrencyId, "城市课程不含宿舍和三餐，Makati住宿与通勤需自行规划", now);
      UpsertFee(context, schoolId, "签证 / 保险 / 停留", 0m, PhpCurrencyId, "国际学生按停留时间、护照和行程另行确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedBerlitzPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == BerlitzSchoolId ||
        x.Name == BerlitzSchoolName ||
        x.Name == LegacyBerlitzSchoolName ||
        x.Name == "Berlitzph" ||
        x.Name == "Berlitz");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = BerlitzSchoolId,
          Name = BerlitzSchoolName,
          CreatedDate = new DateTime(2020, 6, 9, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = BerlitzSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2020, 6, 9, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string berlitzLessonNote = "Berlitz Philippines官网费用参考；Starter Course有公开PHP公告价，常规私教、小组、企业、测评和TELC项目以学校正式报价为准";

      UpsertLesson(context, schoolId, "Berlitz Starter Course", 1, 3200m, "官网2025 Starter Course公告公开费用，A1绝对初学者入门课，含学习材料；当前是否开放需当期确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Public English Group Class", 4, 0m, "官网Class Schedules列出English线上/面授公开课时段，最低人数开班；费用需当期确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Private Language Classes", 4, 0m, "一对一课程可线上或Makati面授，按语言、级别、目标和课时包报价", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Group Language Classes", 4, 0m, "小组课按语言、级别、人数、固定课表和学习中心安排报价", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Business English Short Courses", 1, 0m, "官网Business English公告列出Negotiations、Email and Business Writing、Presentation、Customer Service、English in the Workplace等模块；费用需确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Corporate Language Training", 4, 0m, "企业语言培训按员工人数、行业词汇、岗位目标、交付方式和预算定制报价", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Berlitz Connect 6 Months", 24, 0m, "官网Self-paced页列出6个月订阅，含24/7材料、10次实时口语练习和30+练习主题；费用需确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Berlitz Connect 12 Months", 48, 0m, "官网Self-paced页列出12个月订阅，含24/7材料、25次实时口语练习和30+练习主题；费用需确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Language Testing and Assessment", 1, 0m, "官网说明测评可覆盖口语、写作、听读、SOPI和企业评估；费用按项目确认", now, berlitzLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "TELC Exam Preparation and Testing", 1, 0m, "TELC备考、考试日期、报名费和名额需按当期考试安排确认", now, berlitzLessonNote, PhpCurrencyId);

      UpsertRoom(context, schoolId, "住宿自理", 4, 0m, "Berlitz Philippines不是传统寄宿制ESL学校；酒店、公寓或亲友住宿需另行安排", now, PhpCurrencyId);

      UpsertFee(context, schoolId, "Placement / Proficiency Check", 0m, PhpCurrencyId, "Learning Cycle会先了解学习目标、水平和需求；费用和形式需按课程确认", now);
      UpsertFee(context, schoolId, "教材 / Student Portal", 0m, PhpCurrencyId, "按课程材料、学生门户、自学平台和练习资源规则确认", now);
      UpsertFee(context, schoolId, "Corporate Customization", 0m, PhpCurrencyId, "企业课程按员工人数、岗位、行业词汇、交付方式和预算报价", now);
      UpsertFee(context, schoolId, "Testing / TELC", 0m, PhpCurrencyId, "语言测评、TELC报名、证书和备考费用需按考试月份和项目确认", now);
      UpsertFee(context, schoolId, "住宿 / 餐食 / 通勤", 0m, PhpCurrencyId, "Makati城市课程不含宿舍、三餐和接送，需自行规划", now);
      UpsertFee(context, schoolId, "签证 / 保险 / 停留", 0m, PhpCurrencyId, "国际学生按停留时间、护照和行程另行确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedMbcPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == MbcSchoolId ||
        x.Name == MbcSchoolName ||
        x.Name == LegacyMbcSchoolName ||
        x.Name == "MBC" ||
        x.Name == "Manila Business College Foundation");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = MbcSchoolId,
          Name = MbcSchoolName,
          CreatedDate = new DateTime(2000, 9, 15, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = MbcSchoolName;
      }

      var schoolId = school.Id;
      const string mbcLessonNote = "Manila Business College官网资料参考；官网未公开完整国际学生学费表，常规课程、杂费、住宿和签证协助需以学校当期书面回复为准";

      UpsertLesson(context, schoolId, "Senior High School ABM Track", 4, 0m, "官网列出Grade 11 ABM Track；学费、杂费、年级资格和国际学生材料需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "BSBA Major in Marketing", 16, 0m, "官网本科方向；Marketing覆盖产品、品牌、销售、市场规划和公关，费用需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "BSBA Major in Management", 16, 0m, "官网本科方向；Management覆盖Accounting、Finance、Management、Marketing等商科领域，费用需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "B.S. Accountancy", 16, 0m, "官网本科方向；会计、审计、行业和政府财务路线，费用和入学门槛需确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "B.S. Hospitality Management", 16, 0m, "官网本科方向；酒店运营、旅游、餐饮和服务业管理，费用需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "B.S. Information Systems", 16, 0m, "官网本科方向；ICT应用设计、开发、测试、实施和维护，费用需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Night Class - BSBA Management", 4, 0m, "官网列出Tuesday-Friday 6-9pm，Modular 1 Subject at a Time；是否仍开放和费用需确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Weekend Class - BS Hospitality Management", 4, 0m, "官网列出Saturday-Sunday，Modular 1 Subject at a Time；是否仍开放和费用需确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "TESDA Courses", 4, 0m, "官网列出TESDA Courses入口；具体项目、证书、名额、实习和费用需当期确认", now, mbcLessonNote, PhpCurrencyId);
      UpsertLesson(context, schoolId, "Scholarship Programs", 4, 0m, "官网列出USP、KEI、YEP；公开金额多附本地学生资格条件，国际学生需单独确认", now, mbcLessonNote, PhpCurrencyId);

      UpsertRoom(context, schoolId, "Dormitory / 住宿需确认", 4, 0m, "官网介绍提到dormitories，但未公开房型、价格、餐食、门禁、押金和空位；申请前需单独核对", now, PhpCurrencyId);

      UpsertFee(context, schoolId, "Tuition and Miscellaneous Fees", 0m, PhpCurrencyId, "常规学费和杂费未公开完整国际学生价目表；按学年、课程、学生身份和付款节点核价", now);
      UpsertFee(context, schoolId, "International Student Documents", 0m, PhpCurrencyId, "Admission页列出认证学历、无犯罪证明、个人历史陈述、护照/签证、资金证明、良民证明和照片等", now);
      UpsertFee(context, schoolId, "Passport / Visa Assistance", 0m, PhpCurrencyId, "Admission页说明Passport/Visa可由MBC协助处理；费用和责任范围需书面确认", now);
      UpsertFee(context, schoolId, "Dormitory / Meals / Commute", 0m, PhpCurrencyId, "住宿、餐食、通勤和押金不能只凭官网dormitories描述估算", now);
      UpsertFee(context, schoolId, "USP Chairman Registration Fee Reference", 500m, PhpCurrencyId, "官网奖学金页公开：Free Tuition & Fees = Php 0/term，To Pay Php 500 Registration Fee；含本地资格条件", now);
      UpsertFee(context, schoolId, "USP Freshmen Fixed Term Reference", 12000m, PhpCurrencyId, "官网奖学金页公开：USP Freshmen Fixed Php 12k/term；国际学生不可自动套用", now);
      UpsertFee(context, schoolId, "USP Freshmen Down Payment Reference", 3000m, PhpCurrencyId, "官网奖学金页公开：DP = Php 3k + Php 500 Registration Fee；国际学生不可自动套用", now);
      UpsertFee(context, schoolId, "Scholarship Registration Fee Reference", 500m, PhpCurrencyId, "官网奖学金页公开的注册费参考；奖学金资格需按学校规则确认", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedIloiloWePricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == IloiloWeSchoolId ||
        x.Name == IloiloWeSchoolName ||
        x.Name == LegacyIloiloWeSchoolName ||
        x.Name == AlternateIloiloWeSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = IloiloWeSchoolId,
          Name = IloiloWeSchoolName,
          CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = IloiloWeSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2003, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "WE Academy Iloilo 2026年价目表；所列为4周USD课程费，住宿费、注册费和当地费用另计";

      UpsertLesson(context, schoolId, "ESL A", 4, 570m, "一对一3节 + 团体课2节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL B", 4, 660m, "一对一4节 + 团体课1节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL C", 4, 710m, "一对一4节 + 团体课2节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL D", 4, 860m, "一对一5节 + 团体课2节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "TOEIC", 4, 820m, "一对一4节 + 团体课2节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Business", 4, 820m, "一对一4节 + 团体课2节 + 选修课2节（周五除外）", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS", 4, 980m, "一对一4节 + 团体课2节 + 选修课2节（周五除外）；每4周一次模考", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Junior", 4, 840m, "一对一6节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Guardian", 4, 460m, "一对一3节", now, lessonNote, UsdCurrencyId);

      UpsertRoom(context, schoolId, "单人间", 4, 820m, "WE Academy Iloilo 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "双人间", 4, 580m, "WE Academy Iloilo 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "三人间", 4, 530m, "WE Academy Iloilo 2026年价目表4周住宿费", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "家庭房", 4, 580m, "WE Academy Iloilo 2026年价目表4周住宿费；仅2间，两房一厅，适合3至4人家庭", now, UsdCurrencyId);

      UpsertFee(context, schoolId, "Registration Fee", 100m, UsdCurrencyId, "前期支付费用；WE Academy Iloilo注册费USD100", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedIloiloPiaPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == IloiloPiaSchoolId ||
        x.Name == IloiloPiaSchoolName ||
        x.Name == IloiloPiaFullSchoolName ||
        x.Name == IloiloPiaAlternateSchoolName);

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = IloiloPiaSchoolId,
          Name = IloiloPiaSchoolName,
          CreatedDate = new DateTime(2012, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = IloiloPiaSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2012, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "PIA Iloilo 2024年价目表；所列为4周USD课程费，住宿费、注册费和其他当地费用另计";
      const string roomNote = "PIA Iloilo 2024年价目表；校外合作酒店4周USD住宿费，房态和当前合作酒店需在报名时确认";

      UpsertLesson(context, schoolId, "ESL / 考试课程 1", 4, 615m, "一对一4节 + 小组课2节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL / 考试课程 2", 4, 692m, "一对一4节 + 小组课3节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL / 考试课程 3", 4, 769m, "一对一4节 + 小组课4节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL / 完整考试课程", 4, 846m, "一对一6节 + 小组课2节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Power Speaking A", 4, 769m, "一对一6节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Power Speaking B", 4, 885m, "一对一7节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "Power Speaking C", 4, 1000m, "一对一8节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "监护人课程", 4, 462m, "一对一4节", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "青少年课程", 4, 538m, "一对一4节", now, lessonNote, UsdCurrencyId);

      UpsertRoom(context, schoolId, "校外合作酒店单人间", 4, 923m, roomNote, now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "校外合作酒店双人间", 4, 692m, roomNote, now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "校外合作酒店三人间", 4, 615m, roomNote, now, UsdCurrencyId);

      UpsertFee(context, schoolId, "Registration Fee", 100m, UsdCurrencyId, "PIA Iloilo 2024年价目表一次性注册费USD100", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedEroomPricingAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      var school = context.Schools.FirstOrDefault(x =>
        x.Id == EroomSchoolId ||
        x.Name == EroomSchoolName ||
        x.Name == EroomFullSchoolName ||
        x.Name == EroomAlternateSchoolName ||
        x.Name == "E-Room Bacolod");

      if (school == null)
      {
        school = new XiaoJuanSchoolPayment.Server.Data.Models.School
        {
          Id = EroomSchoolId,
          Name = EroomSchoolName,
          CreatedDate = new DateTime(2005, 1, 1, 0, 0, 0, DateTimeKind.Utc),
        };
        context.Schools.Add(school);
      }
      else
      {
        school.Name = EroomSchoolName;
        if (school.CreatedDate == default)
        {
          school.CreatedDate = new DateTime(2005, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        }
      }

      var schoolId = school.Id;
      const string lessonNote = "E-Room Bacolod 2024年价目表；所列为4周USD课程费，住宿费、注册费和其他当地费用另计";

      UpsertLesson(context, schoolId, "ESL / 青少年 Course A", 4, 600m, "5节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL / 青少年 Course B", 4, 670m, "6节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "ESL / 青少年 Course C", 4, 740m, "7节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS / TOEIC / 商务英语 Course A", 4, 730m, "5节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS / TOEIC / 商务英语 Course B", 4, 800m, "6节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "IELTS / TOEIC / 商务英语 Course C", 4, 870m, "7节一对一 + 1节团体课 + 1节选修课", now, lessonNote, UsdCurrencyId);
      UpsertLesson(context, schoolId, "监护人课程", 4, 450m, "4节一对一", now, "必须与青少年学生一起报名，不可单独报名，且不能选择单人间", UsdCurrencyId);
      UpsertLesson(context, schoolId, "幼儿园课程", 4, 990m, "6小时（09:00-16:00，含1小时休息）", now, "休息时段需由家长自行接送，具体安排请在报名时确认", UsdCurrencyId);

      UpsertRoom(context, schoolId, "三人间 / Triple", 4, 550m, "2024费用表中价格最低的房型", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "双人间 / Double", 4, 600m, "适合朋友同行、亲子或希望兼顾预算与空间的学生", now, UsdCurrencyId);
      UpsertRoom(context, schoolId, "单人间 / Single", 4, 750m, "监护人课程不能选择单人间", now, UsdCurrencyId);

      UpsertFee(context, schoolId, "注册费", 100m, UsdCurrencyId, "E-Room Bacolod 2024年价目表一次性注册费USD100", now);

      await context.SaveChangesAsync();
    }

    private static async Task SeedRegionalStartingPricesAsync(AppDbContext context)
    {
      var now = DateTime.UtcNow;
      static DateTime Established(int year) => new(year, 1, 1, 0, 0, 0, DateTimeKind.Utc);

      var startingPrices = new[]
      {
        new RegionalStartingPriceSeed(MintSchoolName, 1900m, UsdCurrencyId, "4周1,900美元起（Lite ESL + Deluxe Twin + 注册费；当地费用另计）", Established(2026), new[] { "English MINT International Academy", "English MINT" }),
        new RegionalStartingPriceSeed("菲律宾宿务 CIA 语言学校", 1750m, UsdCurrencyId, "4周USD 1,750起（2026课程价：Regular ESL + 四人房 + 注册费）；符合2027新价条件时USD 1,850起", Established(2003), new[] { CiaSchoolName, "菲律宾宿务CIA语言学校" }),
        new RegionalStartingPriceSeed(BtesSchoolName, 1000m, UsdCurrencyId, "4周1,000美元限时ALL IN ONE套餐（完整就学于2026/08/23–2027/01/16；电费、接机、押金等另计）", Established(2022), new[] { "BTES English Academy", "Brainy Tutelage English School", "BTES" }),
        new RegionalStartingPriceSeed("菲律宾宿务First English Global College", 198000m, JpyCurrencyId, "JPY 198,000 / 4周起", Established(2013), new[] { "First English Global College", "First English" }),
        new RegionalStartingPriceSeed("菲律宾宿务CIEC", 1905m, UsdCurrencyId, "1,905美元 / 4周起（幼儿园＋三人房95折及新生注册费）", Established(2012), new[] { "CIEC", "CIEC Global" }),
        new RegionalStartingPriceSeed("菲律宾宿务ELSA International Language School", 1850m, UsdCurrencyId, "USD 1,850 / 4周起（Super Basic ESL + 五人间 + 注册费）", Established(2004), new[] { "ELSA International Language School", "ELSA" }),
        new RegionalStartingPriceSeed("菲律宾宿务ETHOS Language School", 1438m, UsdCurrencyId, "USD 1,438 / 4周起", Established(2013), new[] { "ETHOS Language School", "ETHOS" }),
        new RegionalStartingPriceSeed(ImsSchoolName, 1382.5m, UsdCurrencyId, "USD 1,382.50 / 4周起（Essential ESL 4 + 四人房 + 95折 + 不可减注册费）", Established(2013), new[] { "IMS Academy", "IMS Academy Cebu" }),
        new RegionalStartingPriceSeed("菲律宾宿务PJ Academy语言学校", 1670m, UsdCurrencyId, "1,670美元 / 4周起（2027 Basic ESL套餐，含双人间公寓）", Established(2014), new[] { "PJ Academy", "PJ Academy Cebu" }),
        new RegionalStartingPriceSeed("菲律宾宿务TARGET Global English Academy", 1430m, UsdCurrencyId, "USD 1,430 / 4周起", Established(2013), new[] { "TARGET Global English Academy", "TARGET" }),
        new RegionalStartingPriceSeed("菲律宾宿务CIJ Academy（Premium Campus）", 1300m, UsdCurrencyId, "USD 1,300 / 4周起", Established(2003), new[] { "CIJ Academy Premium Campus", "CIJ Premium Campus" }),
        new RegionalStartingPriceSeed("菲律宾宿务Curious World Academy", 1550m, UsdCurrencyId, "USD 1,550 / 4周起", Established(2022), new[] { "Curious World Academy", "CWA" }),
        new RegionalStartingPriceSeed("菲律宾宿务Global Language Cebu", 1720m, UsdCurrencyId, "USD 1,720 / 4周起", Established(2011), new[] { "Global Language Cebu", "GLC" }),
        new RegionalStartingPriceSeed("菲律宾宿务QQEnglish（Beachfront Campus）", 1395m, UsdCurrencyId, "USD 1,395 / 4周起（胶囊学生寮+餐食套餐）", Established(2009), new[] { "QQEnglish Beachfront Campus", "QQEnglish" }),
        new RegionalStartingPriceSeed("菲律宾宿务STARGATE Global Education", 1350m, UsdCurrencyId, "USD 1,350 / 4周起", Established(2017), new[] { "STARGATE Global Education", "STARGATE" }),
        new RegionalStartingPriceSeed("菲律宾宿务Winning English Academy", 1095m, UsdCurrencyId, "USD 1,095 / 4周起（Ocean Cambridge ESL2 Backpacker 8人房）", Established(2015), new[] { "Winning English Academy" }),
        new RegionalStartingPriceSeed("菲律宾宿务GLANT English Academy语言学校", 303m, UsdCurrencyId, "USD 303 / 1周起", Established(2023), new[] { "GLANT English Academy", "GLANT" }),
        new RegionalStartingPriceSeed("菲律宾宿务ICL English Academy", 1050m, UsdCurrencyId, "1,050美元 / 4周淡季校方组合价起（符合日期与住宿条件，不叠加中介优惠）", Established(2022), new[] { "ICL English Academy", "I Crazy Learning Academy" }),
        new RegionalStartingPriceSeed("菲律宾宿务3D Academy", 1189m, UsdCurrencyId, "USD 1,189 / 4周起（课程 + 住宿）", Established(2002), new[] { "3D Academy", "3D Universal English Institute" }),
        new RegionalStartingPriceSeed(CellaUniSchoolName, 1750m, UsdCurrencyId, "1,750美元／4周活动期起（Power Speaking 1＋四人间＋注册费，已计淡季优惠）", Established(2006), new[] { "CELLA Uni Sparta Campus", "CELLA Uni" }),
        new RegionalStartingPriceSeed("菲律宾宿务CG Academy（Sparta Campus）", 1405m, UsdCurrencyId, "USD 1,405 / 4周起（课程住宿思达9折，含注册费；淡季再减USD 150）", Established(2004), new[] { "CG Academy Sparta Campus", "CG Sparta" }),
        new RegionalStartingPriceSeed("菲律宾宿务CG Academy（Banilad Campus）", 1270m, UsdCurrencyId, "USD 1,270 / 4周起（课程住宿思达9折，含注册费；淡季再减USD 150）", Established(2004), new[] { "CG Academy Banilad Campus", "CG Banilad" }),
        new RegionalStartingPriceSeed("菲律宾宿务SMEAG Capital语言学校", 1458m, UsdCurrencyId, "USD 1,458 / 4周淡季起（ESL常规＋校内四人间，9折后再减淡季优惠）", Established(2006), new[] { "SMEAG Capital", "SMEAG Capital Campus" }),
        new RegionalStartingPriceSeed("菲律宾宿务Genius English Academy语言学校", 1400m, UsdCurrencyId, "USD 1,400 / 4周起", Established(2013), new[] { "Genius English Academy" }),
        new RegionalStartingPriceSeed("菲律宾宿务Howdy English Academy语言学校", 874m, UsdCurrencyId, "USD 874 / 1周起", Established(2014), new[] { "Howdy English Academy", "Howdy" }),
        new RegionalStartingPriceSeed("菲律宾宿务I.BREEZE语言学校", 1491m, UsdCurrencyId, "USD 1,491 / 4周起（课程住宿思达9折后含注册费）", Established(2012), new[] { "I.BREEZE", "I.BREEZE International Language Center", "IBREEZE" }),
        new RegionalStartingPriceSeed("菲律宾宿务IU English Academy", 1050m, UsdCurrencyId, "1,050美元 / 4周淡季校方组合价起（符合日期与住宿条件，不叠加中介优惠）", Established(2024), new[] { "IU English Academy" }),
        new RegionalStartingPriceSeed("菲律宾宿务Lapulapu", 2080m, UsdCurrencyId, "USD 2,080 / 4周起", Established(2024), new[] { "Lapulapu", "LCIC" }),
        new RegionalStartingPriceSeed("菲律宾宿务Cebu Blue Ocean Academy", 1820m, UsdCurrencyId, "USD 1,820 / 4周起", Established(2015), new[] { "Cebu Blue Ocean Academy", "CBOA" }),
        new RegionalStartingPriceSeed(CellaPremiumSchoolName, 1275m, UsdCurrencyId, "1,275美元／4周活动期起（Light ESL＋六人房＋注册费，2027/02/14起入学按七五折计算）", Established(2006), new[] { "CELLA Premium Campus", "CELLA Premium" }),
        new RegionalStartingPriceSeed("菲律宾宿务EV语言学校", 1886m, UsdCurrencyId, "USD 1,886 / 4周起（半斯巴达ESL＋四人间，课程及住宿95折）", Established(2002), new[] { EvSchoolName, "菲律宾宿务EV Academy" }),
        new RegionalStartingPriceSeed(CpiSchoolName, 1503m, UsdCurrencyId, "USD 1,503 / 4周起（ESL GENERAL + A栋四人间，思达9折并计入当前淡季优惠）", Established(2015), new[] { LegacyCpiSchoolName }),
        new RegionalStartingPriceSeed(BCebuSchoolName, 1262.25m, UsdCurrencyId, "1,262.25美元 / 4周起（淡季Speed ESL + 三人间，已计思达优惠）", Established(2026), new[] { LegacyBCebuSchoolName, "B'Cebu" }),
        new RegionalStartingPriceSeed(CpilsSchoolName, 1593.03m, UsdCurrencyId, "2027年4周参考1,593.03美元（General ESL＋四人房，含注册费及符合条件优惠；到校费用另计）", Established(2001), new[] { LegacyCpilsSchoolName }),
        new RegionalStartingPriceSeed(FellaSchoolName, 1715m, UsdCurrencyId, "1,715美元 / 4周起（PIC-4＋3A三人间，含新生注册费及思达95折）", Established(2006), new[] { LegacyFellaSchoolName }),
        new RegionalStartingPriceSeed(PhilinterSchoolName, 1560m, UsdCurrencyId, "1,560美元 / 4周起（思达9折后含注册费）", Established(2003), new[] { LegacyPhilinterSchoolName }),

        new RegionalStartingPriceSeed(PinesSchoolName, 1420m, UsdCurrencyId, "课程+住宿4周USD 1,420起", Established(2001), new[] { LegacyPinesSchoolName }),
        new RegionalStartingPriceSeed(BeciSchoolName, 1240m, UsdCurrencyId, "USD 1,240 / 4周起（EOP Lite ESL + 四人房，中介优惠免注册费）", Established(2002), new[] { LegacyBeciSchoolName }),
        new RegionalStartingPriceSeed("菲律宾碧瑶API BECI（City Campus）", 1270m, UsdCurrencyId, "USD 1,270 / 4周起（Lite ESL + Studio四人间，中介优惠免注册费）", Established(2022), new[] { "API BECI City Campus", "APIBECI City Campus" }),
        new RegionalStartingPriceSeed(JicSchoolName, 1460m, UsdCurrencyId, "Challenger 4周约USD 1,460起", Established(2002), new[] { LegacyJicSchoolName, JicAcademyBaguioName }),
        new RegionalStartingPriceSeed(MonolSchoolName, 1250m, UsdCurrencyId, "1,250美元／4周起（ESL 4＋四人间胶囊式上下铺＋注册费原价）", Established(2003), new[] { LegacyMonolChineseSchoolName, LegacyMonolSchoolName, MonolFullSchoolName }),
        new RegionalStartingPriceSeed(WalesSchoolName, 1700m, UsdCurrencyId, "1,700美元／4周起（EEP Lite＋Share Type双人房＋报名费）", Established(2006), new[] { LegacyWalesSchoolName, WalesFullSchoolName, WalesShortSchoolName }),
        new RegionalStartingPriceSeed(AnjSchoolName, 1377.5m, UsdCurrencyId, "1,377.5美元／4周起（Eco Relax Lite＋Deluxe三人房，已免100美元注册费并按95折计算）", Established(2008), new[] { LegacyAnjSchoolName, "A&J" }),
        new RegionalStartingPriceSeed("HELP English（Longlong Campus）", 1580m, UsdCurrencyId, "4周USD 1,580起（ESL + 双人间；注册费USD 100另计）", Established(1996), new[] { "HELP English Longlong Campus", "HELP Longlong" }),

        new RegionalStartingPriceSeed("菲律宾克拉克 CIP语言学校", 8340m, CnyCurrencyId, "人民币8,340元 / 4周主费起（Light ESL + 校内三人间）；另加注册费600元，合计8,940元，当地费另计", Established(2007), new[] { "CIP", "CIP English", "CIP English Kepos" }),
        new RegionalStartingPriceSeed(EgSchoolName, 1540m, UsdCurrencyId, "USD 1,540 / 4周起（ESL 4 + 宿舍1&2四人间 + 注册费）", Established(2013), new[] { LegacyEgSchoolName, EgFullSchoolName }),
        new RegionalStartingPriceSeed(WeSchoolName, 1500m, UsdCurrencyId, "USD 1,500 / 4周起（ESL 4 + 四人间 + 注册费）", Established(2016), new[] { LegacyWeSchoolName }),
        new RegionalStartingPriceSeed("菲律宾克拉克TALK Academy语言学校", 1280m, UsdCurrencyId, "USD 1,280 / 4周主费起参考", Established(2022), new[] { "TALK Academy Clark", "Clark TALK Academy" }),
        new RegionalStartingPriceSeed(HelpSchoolName, 1500m, UsdCurrencyId, "USD 1,500 / 4周课程住宿起，注册费USD 100另计", Established(1996), new[] { LegacyHelpSchoolName, HelpClarkSchoolName }),
        new RegionalStartingPriceSeed(AelcSchoolName, 1387m, UsdCurrencyId, "USD 1,387 / 4周起历史参考", Established(2008), new[] { LegacyAelcSchoolName, AelcFullSchoolName }),
        new RegionalStartingPriceSeed("菲律宾克拉克HANA Academy", 1470m, UsdCurrencyId, "4周1,470美元起（Light ESL + 双人间；注册费100美元和当地费用另计）", Established(2019), new[] { "HANA Academy", "Clark HANA Academy" }),

        new RegionalStartingPriceSeed(EnderunSchoolName, 40000m, PhpCurrencyId, "PHP 40,000 / 月起参考", Established(2005), new[] { LegacyEnderunSchoolName }),
        new RegionalStartingPriceSeed(AmericanEnglishSchoolName, 14800m, PhpCurrencyId, "PHP 14,800 / 40小时起参考", Established(2006), new[] { LegacyAmericanEnglishSchoolName }),
        new RegionalStartingPriceSeed(BerlitzSchoolName, 3200m, PhpCurrencyId, "PHP 3,200 Starter Course公告价；常规课需核价", Established(2020), new[] { LegacyBerlitzSchoolName }),

        new RegionalStartingPriceSeed(EroomSchoolName, 1250m, UsdCurrencyId, "USD 1,250 / 4周起（ESL / 青少年 Course A + 三人间 + 注册费；2024参考）", Established(2005), new[] { EroomFullSchoolName, EroomAlternateSchoolName, "E-Room Bacolod" }),

        new RegionalStartingPriceSeed(IloiloWeSchoolName, 1100m, UsdCurrencyId, "USD 1,100 / 4周起（ESL A + 三人间；注册费另计）", Established(2003), new[] { LegacyIloiloWeSchoolName, AlternateIloiloWeSchoolName }),
        new RegionalStartingPriceSeed(IloiloPiaSchoolName, 1330m, UsdCurrencyId, "USD 1,330 / 4周起（ESL / 考试课程1 + 校外合作酒店三人间 + 注册费；2024参考）", Established(2012), new[] { IloiloPiaFullSchoolName, IloiloPiaAlternateSchoolName }),
        new RegionalStartingPriceSeed("菲律宾伊洛伊洛MK Language Training Center", 1270m, UsdCurrencyId, "USD 1,270 + PHP当地费起（ESL Basic + 4人亲子房 + 注册费）", Established(2002), new[] { "MK Language Training Center", "MK Education", "Metro Korea Language Training Center" }),
        new RegionalStartingPriceSeed("菲律宾怡朗GITC College International Language Center", 930m, UsdCurrencyId, "USD 930起 + 注册费", Established(2003), new[] { "GITC College International Language Center", "Green International Technological College Language Center" }),

        new RegionalStartingPriceSeed("菲律宾长滩岛Boracay Coco English Academy", 1500m, UsdCurrencyId, "USD 1,500起含注册费", Established(2018), new[] { "Boracay Coco English Academy" }),
        new RegionalStartingPriceSeed("菲律宾长滩岛Paradise English Boracay Language Institute", 1072m, UsdCurrencyId, "USD 1,072起含注册费", Established(2005), new[] { "Paradise English Boracay Language Institute", "Paradise English Language Institute", "Paradise English Boracay" }),
      };

      var knownSchools = context.Schools.ToList();

      foreach (var startingPrice in startingPrices)
      {
        var school = FindSchoolByNames(knownSchools, startingPrice);

        if (school == null)
        {
          school = new XiaoJuanSchoolPayment.Server.Data.Models.School
          {
            Id = Guid.NewGuid(),
            Name = startingPrice.SchoolName,
            CreatedDate = startingPrice.CreatedDate,
          };
          context.Schools.Add(school);
          knownSchools.Add(school);
        }
        else if (school.CreatedDate == default)
        {
          school.CreatedDate = startingPrice.CreatedDate;
        }

        UpsertFee(
          context,
          school.Id,
          "页面起始价",
          startingPrice.Amount,
          startingPrice.CurrencyId,
          $"城市或学校页面显示的起始价格：{startingPrice.PriceText}；用于后台维护页面参考价，正式报价仍需按学校当期invoice确认",
          now);
      }

      await context.SaveChangesAsync();
    }

    private static XiaoJuanSchoolPayment.Server.Data.Models.School? FindSchoolByNames(
      IEnumerable<XiaoJuanSchoolPayment.Server.Data.Models.School> schools,
      RegionalStartingPriceSeed startingPrice)
    {
      var names = new[] { startingPrice.SchoolName }
        .Concat(startingPrice.Aliases)
        .Where(x => !string.IsNullOrWhiteSpace(x))
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray();

      return schools.FirstOrDefault(school => names.Contains(school.Name, StringComparer.OrdinalIgnoreCase));
    }

    private sealed record RegionalStartingPriceSeed(
      string SchoolName,
      decimal Amount,
      int CurrencyId,
      string PriceText,
      DateTime CreatedDate,
      string[] Aliases);

    private static void AddLessonIfMissing(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal price,
      string description,
      string note,
      DateTime lastUpdated)
    {
      if (context.SchoolLessons.Any(x => x.SchoolId == schoolId && x.Name == name && x.Week == 1))
      {
        return;
      }

      context.SchoolLessons.Add(new SchoolLesson
      {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Name = name,
        Week = 1,
        Price = price,
        CurrencyId = UsdCurrencyId,
        Description = description,
        Note = note,
        LastUpdated = lastUpdated,
      });
    }

    private static void AddLessonIfMissing(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal price,
      string description,
      string note,
      DateTime lastUpdated,
      int week)
    {
      if (context.SchoolLessons.Any(x => x.SchoolId == schoolId && x.Name == name && x.Week == week))
      {
        return;
      }

      context.SchoolLessons.Add(new SchoolLesson
      {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Name = name,
        Week = week,
        Price = price,
        CurrencyId = UsdCurrencyId,
        Description = description,
        Note = note,
        LastUpdated = lastUpdated,
      });
    }

    private static void AddRoomIfMissing(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal price,
      string description,
      DateTime lastUpdated)
    {
      if (context.SchoolRooms.Any(x => x.SchoolId == schoolId && x.Name == name && x.Week == 1))
      {
        return;
      }

      context.SchoolRooms.Add(new SchoolRoom
      {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Name = name,
        Week = 1,
        Price = price,
        CurrencyId = UsdCurrencyId,
        Description = description,
        LastUpdated = lastUpdated,
      });
    }

    private static void AddRoomIfMissing(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal price,
      string description,
      DateTime lastUpdated,
      int week)
    {
      if (context.SchoolRooms.Any(x => x.SchoolId == schoolId && x.Name == name && x.Week == week))
      {
        return;
      }

      context.SchoolRooms.Add(new SchoolRoom
      {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Name = name,
        Week = week,
        Price = price,
        CurrencyId = UsdCurrencyId,
        Description = description,
        LastUpdated = lastUpdated,
      });
    }

    private static void AddFeeIfMissing(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal fee,
      int currencyId,
      string description,
      DateTime lastUpdated)
    {
      if (context.SchoolFees.Any(x => x.SchoolId == schoolId && x.Name == name))
      {
        return;
      }

      context.SchoolFees.Add(new SchoolFee
      {
        Id = Guid.NewGuid(),
        SchoolId = schoolId,
        Name = name,
        Fee = fee,
        CurrencyId = currencyId,
        Description = description,
        LastUpdated = lastUpdated,
      });
    }

    private static void UpsertLesson(
      AppDbContext context,
      Guid schoolId,
      string name,
      int week,
      decimal price,
      string description,
      DateTime lastUpdated,
      string note = "CIA 2026年4周课程费参考；1/2/3周分别按4周课程费和住宿费的40%/60%/80%计算；最终以学校正式报价为准",
      int currencyId = UsdCurrencyId)
    {
      var lesson = context.SchoolLessons.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name && x.Week == week);

      if (lesson == null)
      {
        context.SchoolLessons.Add(new SchoolLesson
        {
          Id = Guid.NewGuid(),
          SchoolId = schoolId,
          Name = name,
          Week = week,
          Price = price,
          CurrencyId = currencyId,
          Description = description,
          Note = note,
          LastUpdated = lastUpdated,
        });
        return;
      }

      lesson.Price = price;
      lesson.CurrencyId = currencyId;
      lesson.Description = description;
      lesson.Note = note;
      lesson.LastUpdated = lastUpdated;
    }

    private static void UpsertRoom(
      AppDbContext context,
      Guid schoolId,
      string name,
      int week,
      decimal price,
      string description,
      DateTime lastUpdated,
      int currencyId = UsdCurrencyId)
    {
      var room = context.SchoolRooms.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name && x.Week == week);

      if (room == null)
      {
        context.SchoolRooms.Add(new SchoolRoom
        {
          Id = Guid.NewGuid(),
          SchoolId = schoolId,
          Name = name,
          Week = week,
          Price = price,
          CurrencyId = currencyId,
          Description = description,
          LastUpdated = lastUpdated,
        });
        return;
      }

      room.Price = price;
      room.CurrencyId = currencyId;
      room.Description = description;
      room.LastUpdated = lastUpdated;
    }

    private static void RemoveRoom(AppDbContext context, Guid schoolId, string name, int week)
    {
      var room = context.SchoolRooms.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name && x.Week == week);

      if (room != null)
      {
        context.SchoolRooms.Remove(room);
      }
    }

    private static void RemoveLesson(AppDbContext context, Guid schoolId, string name, int week)
    {
      var lesson = context.SchoolLessons.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name && x.Week == week);

      if (lesson != null)
      {
        context.SchoolLessons.Remove(lesson);
      }
    }

    private static void RemoveFee(AppDbContext context, Guid schoolId, string name)
    {
      var fee = context.SchoolFees.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name);

      if (fee != null)
      {
        context.SchoolFees.Remove(fee);
      }
    }

    private static void UpsertFee(
      AppDbContext context,
      Guid schoolId,
      string name,
      decimal fee,
      int currencyId,
      string description,
      DateTime lastUpdated)
    {
      var schoolFee = context.SchoolFees.FirstOrDefault(x => x.SchoolId == schoolId && x.Name == name);

      if (schoolFee == null)
      {
        context.SchoolFees.Add(new SchoolFee
        {
          Id = Guid.NewGuid(),
          SchoolId = schoolId,
          Name = name,
          Fee = fee,
          CurrencyId = currencyId,
          Description = description,
          LastUpdated = lastUpdated,
        });
        return;
      }

      schoolFee.Fee = fee;
      schoolFee.CurrencyId = currencyId;
      schoolFee.Description = description;
      schoolFee.LastUpdated = lastUpdated;
    }
  }
}
