import { readVideoShareCode, videoShareCode, videoShareLabel, videoSharePath, videoShareTitle } from './video-share';

describe('video share links', () => {
  it('round-trips a site video without showing its folder in the link', () => {
    const target = { src: '/assets/ev/videos/campus-tour.mp4', poster: '/assets/ev/videos/poster-campus-tour.jpg', shape: 'tall' as const };
    const path = videoSharePath(target);
    expect(path).toMatch(/^\/video\/[A-Za-z0-9_-]+$/);
    expect(path).not.toContain('ev');
    expect(readVideoShareCode(path.slice('/video/'.length))).toEqual(target);
  });

  it('accepts CIA-style relative and full-origin paths', () => {
    expect(readVideoShareCode(videoShareCode({ src: 'assets/cia-video/campus-tour-2023.mp4', poster: 'https://sidaqihang.com/assets/cia-video/p.jpg' })))
      .toEqual({ src: '/assets/cia-video/campus-tour-2023.mp4', poster: '/assets/cia-video/p.jpg', shape: 'wide' });
    expect(videoShareCode({ src: 'https://example.com/assets/a.mp4' })).toBe('');
  });

  it('accepts published uploads and defaults the shape to wide', () => {
    const code = videoShareCode({ src: '/school/media-file/42' });
    expect(readVideoShareCode(code)).toEqual({ src: '/school/media-file/42', poster: undefined, shape: 'wide' });
  });

  it('refuses anything that is not our own media', () => {
    expect(videoShareCode({ src: 'https://example.com/a.mp4' })).toBe('');
    expect(videoShareCode({ src: '/assets/../secret.mp4' })).toBe('');
    expect(readVideoShareCode(btoa('https://example.com/a.mp4||'))).toBeNull();
    expect(readVideoShareCode(btoa('/assets/a.mp4|https://example.com/p.jpg|tall'))).toEqual({ src: '/assets/a.mp4', poster: undefined, shape: 'tall' });
    expect(readVideoShareCode('not a code!')).toBeNull();
    expect(readVideoShareCode('')).toBeNull();
  });

  it('carries the small school code and accepts only its fixed shape', () => {
    expect(videoShareLabel('EV', 3)).toBe('EV-03');
    expect(videoShareLabel('CG斯巴达校区', 2)).toBe('CG SPARTA-02');
    expect(videoShareLabel('MONOL主校区', 12)).toBe('MONOL-12');
    expect(videoShareLabel('HELP 克拉克', 1)).toBe('HELP-01');
    expect(videoShareLabel("B'Cebu", 1)).toBe("B'CEBU-01");
    expect(videoShareLabel('克拉克', 1)).toBe('');
    const code = videoShareCode({ src: '/assets/ev/videos/campus-tour.mp4', label: 'EV-03' });
    expect(readVideoShareCode(code)?.label).toBe('EV-03');
    expect(videoShareCode({ src: '/assets/a.mp4', label: '加微信领优惠-01' })).toBe(videoShareCode({ src: '/assets/a.mp4' }));
    expect(readVideoShareCode(btoa('/assets/a.mp4|||add me on wechat'))?.label).toBeUndefined();
  });

  it('takes the school name out of the share title', () => {
    expect(videoShareTitle('EV主校区 校园导览', ['EV主校区', 'EV'])).toBe('校园导览');
    expect(videoShareTitle('CIA学员访谈', ['CIA', 'CIA'])).toBe('学员访谈');
    expect(videoShareTitle('双人间', ['HELP Clark', 'HELP'])).toBe('双人间');
    expect(videoShareTitle('CIA', ['CIA'])).toBe('视频分享');
  });
});
