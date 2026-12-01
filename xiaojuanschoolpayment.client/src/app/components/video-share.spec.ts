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

  it('names the school and then the video, never the school twice', () => {
    expect(videoShareTitle('校内宿舍', ['EV', 'EV'])).toBe('EV 校内宿舍');
    expect(videoShareTitle('EV主校区 校园导览', ['EV', 'EV主校区'])).toBe('EV 校园导览');
    expect(videoShareTitle('CIA学员访谈', ['CIA', 'CIA'])).toBe('CIA 学员访谈');
    expect(videoShareTitle('双人间', ['HELP 克拉克', 'HELP'])).toBe('HELP 克拉克 双人间');
    expect(videoShareTitle('CIA', ['CIA'])).toBe('CIA 视频');
    expect(videoShareTitle('学员访谈', [])).toBe('学员访谈');
  });

  it('carries a plain title and drops one with contact details', () => {
    const title = 'EV 越南学员 James：雅思5.0到7.0';
    expect(readVideoShareCode(videoShareCode({ src: '/assets/ev/videos/student-james.mp4', label: 'EV-06', title }))?.title).toBe(title);
    expect(readVideoShareCode(videoShareCode({ src: '/assets/a.mp4', title: 'QQEnglish IT Park 校园' }))?.title).toBe('QQEnglish IT Park 校园');
    for (const bad of ['加微信 abc', '电话 13800138000', '看 www.example.com', '<b>x</b>', '很长'.repeat(30)]) {
      expect(readVideoShareCode(videoShareCode({ src: '/assets/a.mp4', title: bad }))?.title).toBeUndefined();
      expect(readVideoShareCode(btoa('/assets/a.mp4||||' + encodeURIComponent(bad)))?.title).toBeUndefined();
    }
    expect(readVideoShareCode(btoa('/assets/a.mp4||||%E0%A4%A'))).toEqual({ src: '/assets/a.mp4', poster: undefined, shape: 'wide' });
  });
});
