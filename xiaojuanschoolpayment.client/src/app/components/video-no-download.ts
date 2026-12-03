/**
 * No page offers its videos for download (user decision 2026-11-30): every <video> on every page, including ones
 * added later and the CIA page, gets controlsList="nodownload", which removes 下载 from the player's ⋮ menu, and a
 * right-click on a video no longer opens the browser's 视频另存为 menu. This hides the download controls; it cannot
 * stop someone who copies the file address on purpose.
 *
 * Browser only: the root component calls it after the first render, never during prerendering, and outside the
 * Angular zone (inside it, every observer callback ran change detection, which re-created page lists and hung pages).
 */
export function blockVideoDownloads(doc: Document): () => void {
  const mark = (video: Element) => {
    if (video.getAttribute('controlslist') !== 'nodownload') video.setAttribute('controlslist', 'nodownload');
  };
  const markAll = (root: ParentNode) => root.querySelectorAll('video').forEach(mark);

  markAll(doc);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      record.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        const element = node as Element;
        if (element.tagName === 'VIDEO') mark(element);
        else markAll(element);
      });
    }
  });
  observer.observe(doc.body, { childList: true, subtree: true });

  const onContextMenu = (event: Event) => {
    const target = event.target as Element | null;
    if (target && typeof target.closest === 'function' && target.closest('video')) event.preventDefault();
  };
  doc.addEventListener('contextmenu', onContextMenu, true);

  return () => {
    observer.disconnect();
    doc.removeEventListener('contextmenu', onContextMenu, true);
  };
}
