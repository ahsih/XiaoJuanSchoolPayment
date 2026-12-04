// Text and data of the CWA (Curious World Academy, Cebu) page, from the school's own files: the 2027 price list,
// the brochure, the course and campus introductions, the new-student check-in guide, the textbook fee list, the 2027
// holiday calendar, and the school's own photos and room videos (school Drive, read 2026-12-03). The shared Philippine
// school template reads it through cwa-page-profile.ts. Keep it pure data (no Angular, DOM or storage), so the WeChat
// mini program can reuse it. Never add the school's phone, address, website, social accounts, Wi-Fi details or map link.
import type {
  BasicInfoRow,
  CampusBuildingCard,
  CampusPracticalGuide,
  CourseDetailGuide,
  DailyScheduleRow,
  FaqItem,
  GalleryImage,
  HolidayCalendar,
} from '../cia-school/cia-page-content';
import type { PhOfferCard, PhRoomProfile } from '../school-page/ph-school-profile';
import { SCHOOL_REFERENCE_NOTE } from '../school-page/school-reference-note';
import { CWA_LONG_TERM_RULE_ID, CWA_OFF_SEASON_RULE_IDS, CWA_WORKCATION_COURSE_ID } from './cwa-content-config';

/** Closes every content section once; the same line as on every Philippine school page. */
export const CWA_REFERENCE_NOTE = SCHOOL_REFERENCE_NOTE;

export const CWA_PAGE_TEXT = {
  heroLead: '宿务市区的日资语言学校，由酒店改建，宿舍、教室、餐厅和泳池都在同一个校区；步行约7–9分钟到SM City Cebu商场。课程以一对一为主，每天4–7节，按需要选强度。',
  advisorText: 'CWA 2022年开办，日本公司经营，校舍由酒店改建，下楼就能上课，生活上不用来回奔波。学校在宿务市区Mabolo，走路就能到SM City Cebu换钱、购物。课程分一般英语、考试英语、商务英语和打工度假英语，每种都可选标准（4节一对一）、进阶（6节）或密集（7节）。成人有门禁，次日有课22:00前回校，适合想要市区生活、又希望有一定管理的学生；5岁起可由监护人陪同入学。2027年7–8月暑期旺季每周加收60美元。',
  campusIntro: '宿舍、教室、餐厅、泳池和健身房都在同一个校区，楼里有电梯，24小时有保安。',
  galleryIntro: '按区域查看校园、教室、住宿、餐厅和设施；相册内用左右箭头或缩略图切换，点击主图可放大。',
  coursesIntro: '按学习目标分组，每门课下面是每天的课时；点开可看适合人群和说明。每节课50分钟，小组课一般最多8人。',
  roomsPhotoIntro: '点选房型查看实景和视频；各房型价格见上方住宿费表。',
  finalCtaTitle: '想确认 CWA 的空房和2027年报价？',
  finalCtaText: '告诉顾问入学日期、周数、同行人数和想住的房型，我们帮你确认房间并做一份完整报价。',
} as const;

export const CWA_QUICK_INFO = [
  { icon: 'location_on', title: '宿务市区', text: '步行约7–9分钟到SM City Cebu' },
  { icon: 'apartment', title: '酒店改建校舍', text: '宿舍、教室和餐厅在同一个校区' },
  { icon: 'record_voice_over', title: '一对一为主', text: '每天4–7节一对一，三种强度可选' },
  { icon: 'rule', title: '有门禁', text: '成人次日有课22:00前回校' },
  { icon: 'restaurant', title: '每天三餐', text: '含周末和节假日，自助餐' },
  { icon: 'event_busy', title: '暑期旺季', text: '2027/07/04–08/28每周加收60美元' },
];

/** Key facts under the hero title (compact layout); what each area has is in CWA_CAMPUS_BUILDINGS. */
export const CWA_OVERVIEW_FACTS: ReadonlyArray<{ icon: string; label: string; value: string }> = [
  { icon: 'location_on', label: '位置', value: '菲律宾宿务市区Mabolo，距麦克坦机场约30分钟车程，步行约7–9分钟到SM City Cebu' },
  { icon: 'rule', label: '管理', value: '有门禁：成人次日有课22:00前回校、次日无课24:00前；未成年人须由成人陪同外出，20:00前回校' },
  { icon: 'menu_book', label: '课程', value: '一般英语、考试英语（雅思／托福／托业）、商务英语、打工度假英语，各有标准／进阶／密集三种强度；淡季另有Workcation Light' },
  { icon: 'event', label: '入学', value: '周日入住；周一说明会和分级测试，不上正式课程' },
  { icon: 'bed', label: '住宿', value: '校内宿舍：单人间、双人间、三人间、四人间，含每天三餐' },
  { icon: 'event_busy', label: '旺季', value: '2027/07/04–08/28的学习周每周加收60美元' },
];

export const CWA_BASIC_INFO: BasicInfoRow[] = [
  { label: '学校', value: 'Curious World Academy（CWA）' },
  { label: '位置', value: '菲律宾宿务市区（Mabolo）' },
  { label: '开办', value: '2022年，日本公司经营' },
  { label: '管理方式', value: '有门禁（成人次日有课22:00前回校）' },
  { label: '课程', value: '一般英语、考试英语、商务英语、打工度假英语、Workcation Light' },
  { label: '住宿', value: '校内宿舍，单人间到四人间' },
];

export const CWA_SUITABLE_FOR = [
  '第一次出国游学、想住在市区生活方便的学生',
  '想以一对一为主、按需要选每天课量的学生',
  '准备雅思、托福、托业或商务英语的学生',
  '带5岁以上孩子的亲子家庭',
];

export const CWA_NOT_SUITABLE_FOR = [
  '想完全自由、不想有门禁的成人（CWA成人有门禁）',
  '想要海边度假环境的学生（CWA在市区）',
  '需要保分班的考试学生（CWA没有保分课程）',
];

export const CWA_CAMPUS_BUILDINGS: CampusBuildingCard[] = [
  { code: 'STUDY', title: '教学区', icon: 'school', facilities: ['一对一教室和小组教室', '自习室和学生休息区', '旺季另用外部教学楼'] },
  { code: 'DORM', title: '宿舍', icon: 'bed', facilities: ['单人间、双人间、三人间、四人间', '房内有卫浴（马桶、洗手台、淋浴）', '男女分楼层'] },
  { code: 'LIFE', title: '生活设施', icon: 'pool', facilities: ['餐厅：每天三餐自助餐', '泳池、健身房', '医务室，24小时保安'] },
  { code: 'AROUND', title: '学校周边', icon: 'storefront', facilities: ['步行约7–9分钟到SM City Cebu', '附近有便利店、洗衣店和面包店', '距麦克坦机场约30分钟车程'] },
];

const asset = (path: string) => `assets/cwa/${path}.jpg`;

/** Photos come only from CWA's own photo folders (school Drive) and match the labelled area or room. */
export const CWA_GALLERY_IMAGES: GalleryImage[] = [
  { category: '校园', title: '校舍外观', description: '由酒店改建的校舍，宿舍和教室在同一栋楼。', src: asset('campus/building') },
  { category: '校园', title: '校园夜景', description: '晚上的校舍和泳池。', src: asset('campus/building-night') },
  { category: '校园', title: '学校入口', description: 'CWA的正门。', src: asset('campus/entrance') },
  { category: '校园', title: '一楼大厅', description: '新生第一天在这里集合。', src: asset('campus/lobby') },
  { category: '校园', title: '服务台', description: '一楼的学校办公室。', src: asset('campus/front-desk') },
  { category: '校园', title: '保安', description: '学校24小时有保安。', src: asset('campus/security') },
  { category: '校园', title: '老师们', description: 'CWA的菲律宾老师。', src: asset('campus/teachers') },
  { category: '教室', title: '一对一课', description: '一对一课每节50分钟。', src: asset('class/one-to-one') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-to-one-2') },
  { category: '教室', title: '一对一课', description: '一对一上课。', src: asset('class/one-to-one-3') },
  { category: '教室', title: '小组课', description: '小组课一般最多8人。', src: asset('class/group-class') },
  { category: '教室', title: '小组课', description: '小组课上课。', src: asset('class/group-class-2') },
  { category: '教室', title: '一对一教室', description: '一对一教室走廊。', src: asset('class/one-to-one-rooms') },
  { category: '教室', title: '一对一教室', description: '一对一教室内部。', src: asset('class/one-to-one-booth') },
  { category: '教室', title: '小组教室', description: '小组课教室。', src: asset('class/group-room') },
  { category: '教室', title: '小组教室', description: '小组课教室。', src: asset('class/group-room-2') },
  { category: '住宿', title: '单人间', description: '一人一间。', src: asset('rooms/single-01') },
  { category: '住宿', title: '双人间', description: '两人一间。', src: asset('rooms/twin-01') },
  { category: '住宿', title: '三人间', description: '三人一间。', src: asset('rooms/triple-01') },
  { category: '住宿', title: '四人间', description: '四人一间，上下铺。', src: asset('rooms/quad-01') },
  { category: '住宿', title: '房间卫浴', description: '房内有马桶、洗手台和淋浴。', src: asset('rooms/bath-01') },
  { category: '餐厅', title: '学生餐厅', description: '每天三餐，含周末和节假日。', src: asset('dining/dining-hall') },
  { category: '餐厅', title: '自助餐', description: '餐食以自助餐形式供应。', src: asset('dining/buffet') },
  { category: '餐厅', title: '自助餐', description: '每天的菜色会更换。', src: asset('dining/buffet-2') },
  { category: '餐厅', title: '学生餐', description: '荤素搭配。', src: asset('dining/meal') },
  { category: '餐厅', title: '学生餐', description: '学生餐示例。', src: asset('dining/meal-2') },
  { category: '设施', title: '泳池', description: '校内泳池，水深约110厘米。', src: asset('facility/pool-day') },
  { category: '设施', title: '泳池', description: '白天的泳池。', src: asset('facility/pool-day-2') },
  { category: '设施', title: '泳池夜景', description: '泳池开放时间以学校安排为准。', src: asset('facility/pool-night') },
  { category: '设施', title: '健身房', description: '校内健身房。', src: asset('facility/gym') },
  { category: '设施', title: '健身房', description: '有跑步机和力量器械。', src: asset('facility/gym-2') },
  { category: '设施', title: '瑜伽活动', description: '课后活动，自愿参加。', src: asset('facility/yoga') },
];

export const CWA_ALBUM_DESCRIPTIONS = {
  校园: '校舍、大厅、服务台和老师',
  教室: '一对一、小组课和教室',
  住宿: '单人间到四人间和房间卫浴',
  餐厅: '学生餐厅和每天的自助餐',
  设施: '泳池、健身房和课后活动',
} as const;

/**
 * A room video from CWA's own photo folders (school Drive, received 2026-12-03), never from an agency. Each shows
 * exactly one room type. Re-encoded to 720p H.264 in public/assets/cwa/videos/; the seconds showing the room's Wi-Fi
 * name and password label were cut out. The single-room video was left out because it shows a second bed and is
 * titled Single/Double room; the school's promo film was left out (older room shots and a closing search-bar frame).
 */
export interface CwaVideo {
  name: string;
  roomId: string;
  title: string;
  description: string;
  duration: string;
  label: string;
  details: string[];
}

export const cwaVideoSrc = (video: CwaVideo) => `/assets/cwa/videos/${video.name}.mp4`;
export const cwaVideoPoster = (video: CwaVideo) => `/assets/cwa/videos/poster-${video.name}.jpg`;

/**
 * The school's own campus tour from its official YouTube channel @cwaschool ("Curious World Academy Campus Tour",
 * 2:37, about 2026-07; user rule 2026-12-03: videos only from the school's official account). A finished school video,
 * so it is kept whole with its narration; the room's Wi-Fi name and password, a student's name on a room-key tag and a
 * clinic company's posters with QR codes are mosaicked, and Chinese subtitles sit over the blurred English line.
 */
export const CWA_CAMPUS_TOUR = {
  title: '校园导览',
  description: '学校老师带你看大厅、宿舍、餐厅、楼顶、泳池、教室和医务室，中文字幕。设施和开放时间以学校实际安排为准。',
  src: '/assets/cwa/videos/campus-tour.mp4',
  poster: '/assets/cwa/videos/poster-campus-tour.jpg',
  duration: '2:37',
} as const;

export type CwaOfficialVideoCategory = 'campus' | 'class' | 'interview' | 'activity';
export interface CwaOfficialVideo {
  slug: string;
  category: CwaOfficialVideoCategory;
  shape: 'wide' | 'tall';
  duration: string;
  title: string;
  text: string;
  /** Where it came from: the school's YouTube channel (video id) or its Drive folder 视频指南 (file name). */
  source: string;
}

/**
 * The rest of the school's own videos (user request 2026-12-03: "没用的官方视频也用吧"), each kept whole with its
 * sound. Videos with the school's English captions carry Chinese subtitles in the captions' place (one fixed spot per
 * video); the Drive Shorts are the school's own Chinese versions and are only re-encoded. Contacts, Wi-Fi labels,
 * students' names on documents, other companies' signs and logos, maps without China's full territory and the flag
 * of the Taiwan authorities (gray mosaic) are covered. Left out: the native-teacher class advert (claims and a sales
 * message), the student-health Short (another clinic's promotion, possibly filmed outside Cebu), old-campus clips,
 * duplicates and agency videos. Files: `/assets/cwa/videos/<slug>.mp4` and `poster-<slug>.jpg`.
 */
export const CWA_OFFICIAL_VIDEOS: readonly CwaOfficialVideo[] = [
  // <official-videos>
  { slug: 'intro-film-hm44bem5hwc', category: 'campus', shape: 'wide', duration: '10:31', title: 'CWA宿务主校区介绍', text: '介绍CWA宿务主校区的泳池、餐厅、教室、房型和周边商场，日语讲解，中文字幕，以学校实际安排为准。', source: 'YouTube Hm44BEM5hwc' },
  { slug: 'guide-arrival', category: 'campus', shape: 'tall', duration: '0:38', title: '从机场到学校', text: '从宿务机场出口接机、乘厢型车到CWA校舍，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 1cn' },
  { slug: 'guide-check-in', category: 'campus', shape: 'tall', duration: '0:48', title: '入住流程与宿舍', text: '抵达学校后领取钥匙、由学生经理带去房间及楼内设施，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 2cn' },
  { slug: 'guide-first-morning', category: 'campus', shape: 'tall', duration: '1:01', title: '新生首日上午安排', text: '新生首日听规则说明、签文件、参观校园和周边SM商场，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 4cn' },
  { slug: 'guide-dining', category: 'campus', shape: 'tall', duration: '0:43', title: '学校餐厅用餐', text: '自助餐厅取餐方式、开放式厨房和用餐氛围，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 3cn' },
  { slug: 'guide-after-class', category: 'campus', shape: 'tall', duration: '0:40', title: '课后活动与泳池健身房', text: '晚饭后的瑜伽、尊巴、特别课程，以及泳池和健身房，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 8cn' },
  { slug: 'guide-location', category: 'campus', shape: 'tall', duration: '0:38', title: '学校位置与周边出游', text: '学校周边商场、IT Park和巴士总站及周末出游风光，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 10cn' },
  { slug: 'drone-campus-arbq-tbmfle', category: 'campus', shape: 'wide', duration: '0:21', title: '校园航拍', text: '无人机航拍CWA校园主楼、泳池和周边城区，无对白。', source: 'YouTube ARBQ-tBMFlE' },
  { slug: 'campus-tour-2026-gukcixglyia', category: 'campus', shape: 'wide', duration: '2:57', title: '校园设施一览', text: '2026年初拍摄的校园：大厅、餐厅、宿舍、泳池、教室和健身房，无对白，以学校实际安排为准。', source: 'YouTube gUKCiXGLyIA' },
  { slug: 'guide-placement-test', category: 'class', shape: 'tall', duration: '0:37', title: '入学分级测验', text: '分级测验含阅读、听力和口语，测完回来领取结果和课本，以学校实际安排为准，学校官方中文版，中文字幕。', source: 'Drive 5cn' },
  { slug: 'guide-classes', category: 'class', shape: 'tall', duration: '0:35', title: '课程表与上课教室', text: '课程表与两栋教学楼的开放式隔间教室，以及换老师和评价老师，学校官方中文版，中文字幕。', source: 'Drive 6cn' },
  { slug: 'short-pronunciation-6simhazbzp8', category: 'class', shape: 'tall', duration: '0:42', title: '老师谈清晰发音', text: '几位老师讲解发音清晰为什么对沟通很重要，英语讲解，中文字幕。', source: 'YouTube 6sIMhAZBZP8' },
  { slug: 'short-teaching-h2qjczcv49q', category: 'class', shape: 'tall', duration: '0:40', title: '老师谈语法与口语', text: '老师分享学生听不懂时怎么讲解，以及语法和口语怎样结合，英语讲解，中文字幕。', source: 'YouTube H2QjCZcv49Q' },
  { slug: 'interview-japan-hbtcob1f418', category: 'interview', shape: 'wide', duration: '1:49', title: '日本学员谈一对一课和宿务生活', text: '来自北海道的日本学员聊早餐、一对一课、宿务的天气和去瀑布游玩，英语访谈，中文字幕。', source: 'YouTube HbtcOB1F418' },
  { slug: 'interview-japan-iwdq4sc0tma', category: 'interview', shape: 'wide', duration: '1:38', title: '日本学员谈口语课和课后生活', text: '准备去澳大利亚打工度假的日本学员聊口语课、健身房和尊巴舞，英语访谈，中文字幕。', source: 'YouTube iWdq4sC0tmA' },
  { slug: 'interview-japan-004-ho2oj8q', category: 'interview', shape: 'wide', duration: '1:15', title: '日本学员谈英语进步', text: '日本学员聊两个月来口语和词汇的进步，以及在学校和谁练英语，英语访谈，中文字幕。', source: 'YouTube 004-hO2Oj8Q' },
  { slug: 'interview-korea-coedfiwxcvc', category: 'interview', shape: 'wide', duration: '1:57', title: '韩国学员谈课堂和老师', text: '韩国学员聊菲律宾咖啡馆、老师如何调整用词，以及课后和朋友吃各国美食，英语访谈，中文字幕。', source: 'YouTube CoedfIWxcVc' },
  { slug: 'interview-japan-gut6--r5it8', category: 'interview', shape: 'wide', duration: '4:32', title: '日本学员谈学习与爱好', text: '日本学员聊自习时间唱歌、发音练习、校园炸猪排和毕业典礼献唱，英语访谈，中文字幕。', source: 'YouTube GUt6-_R5IT8' },
  { slug: 'interview-korea-5ps1slpelrs', category: 'interview', shape: 'wide', duration: '3:29', title: '韩国学员谈校规和发音纠正', text: '韩国学员聊校规、老师纠正发音和公告板上的浮潜活动，英语访谈，中文字幕，活动以学校实际安排为准。', source: 'YouTube 5PS1SlPELrs' },
  { slug: 'interview-japan-b5ce4ye8vp4', category: 'interview', shape: 'wide', duration: '2:20', title: '日本学员谈周末出游和朋友', text: '日本学员聊周五尊巴舞、奥斯洛布一日游和各国朋友，英语访谈，中文字幕，活动以学校实际安排为准。', source: 'YouTube B5cE4ye8vp4' },
  { slug: 'interview-korea-fhhfocwcmtu', category: 'interview', shape: 'wide', duration: '2:00', title: '韩国学员谈宿务生活', text: '韩国学员聊菲律宾的文化差异、怎样应对炎热天气和宿务人的友善，英语访谈，中文字幕。', source: 'YouTube FHHFoCWcmtU' },
  { slug: 'interview-mongolia-q7hzjgd6720', category: 'interview', shape: 'wide', duration: '2:30', title: '蒙古医生学员谈一对一课', text: '来自蒙古的医生学员聊每天的课程、一对一课的帮助和英语对职业的意义，英语访谈，中文字幕。', source: 'YouTube Q7HzJGD6720' },
  { slug: 'interview-taiwan-r7nepa6-uby', category: 'interview', shape: 'wide', duration: '1:56', title: '中国台湾学员访谈', text: '中国台湾学员聊适合来学习的英语水平、学习方法和对CWA的评价，英语访谈，中文字幕。', source: 'YouTube R7NEPa6_UbY' },
  { slug: 'interview-japan-ecffjcglura', category: 'interview', shape: 'wide', duration: '2:32', title: '日本学员谈校园生活', text: '日本学员聊选择菲律宾的原因、来之前担心的虫子问题和干净的宿舍，英语访谈，中文字幕。', source: 'YouTube ecFfJcgLurA' },
  { slug: 'interview-turkey-01opfnv-ukw', category: 'interview', shape: 'wide', duration: '2:49', title: '土耳其学员谈宿务生活', text: '土耳其学员聊在宿务的安全感、该带的行李、周边美食和网络电力，英语访谈，中文字幕。', source: 'YouTube 01opFnv-Ukw' },
  { slug: 'interview-italy-rf-vntxooqw', category: 'interview', shape: 'wide', duration: '2:56', title: '意大利学员访谈', text: '在德国工作的意大利学员聊来菲律宾的原因、两周课程中的老师和学校安排，德语访谈，中文字幕。', source: 'YouTube Rf_vnTxOoqw' },
  { slug: 'interview-taiwan-japan-rediaoq3iy4', category: 'interview', shape: 'tall', duration: '0:41', title: '中国台湾与日本学员问答', text: '午休时中国台湾和日本学员聊英语进步、各国朋友和选择宿务的原因，英语访谈，中文字幕。', source: 'YouTube RediAOQ3IY4' },
  { slug: 'interview-taiwan-saudi-zumtffib4yg', category: 'interview', shape: 'tall', duration: '0:24', title: '中国台湾与沙特学员访谈', text: '中国台湾和沙特学员聊课余生活、特色课和一对一课，英语访谈，中文字幕，以学校实际安排为准。', source: 'YouTube ZUmTFfIb4Yg' },
  { slug: 'interview-vietnam-japan-ynczgaokb-a', category: 'interview', shape: 'tall', duration: '0:56', title: '越南与日本学员谈来菲原因', text: '越南和日本学员讲述来菲律宾学英语的原因和自己的目标，英语访谈，中文字幕。', source: 'YouTube ynCzgAokb_A' },
  { slug: 'interview-korea-7jq0316uftg', category: 'interview', shape: 'wide', duration: '4:00', title: '韩国学员谈学英语动力', text: '韩国学员聊选择宿务的原因、课外练口语的方法和学英语的动力，英语访谈，中文字幕。', source: 'YouTube 7jQ0316ufTg' },
  { slug: 'interview-korea--cgzl7nimkm', category: 'interview', shape: 'wide', duration: '3:17', title: '韩国学员谈选择宿务', text: '韩国学员聊为何选菲律宾宿务、如何练口语和写英语日记，英语访谈，中文字幕。', source: 'YouTube _cgzl7NIMkM' },
  { slug: 'interview-japan-mum-jjejxh4', category: 'interview', shape: 'wide', duration: '1:00', title: '日本学员谈课程与环境', text: '日本学员利用公司假期来短期游学，聊课程、老师和校园环境，英语访谈，中文字幕。', source: 'YouTube MUM_JJeJxh4' },
  { slug: 'interview-japan-suf3gvkwaks', category: 'interview', shape: 'wide', duration: '1:53', title: '日本学员谈宿舍与生活', text: '日本学员和老师聊学英语的原因、宿舍生活和周边便利，英语访谈，中文字幕。', source: 'YouTube sUF3GvkwAKs' },
  { slug: 'interview-vietnam-hcpwsokb2xc', category: 'interview', shape: 'wide', duration: '7:02', title: '越南学员谈雅思学习', text: '越南学员和老师聊雅思学习、校园生活和个人成长，英语访谈，中文字幕。', source: 'YouTube hCpwsOkb2Xc' },
  { slug: 'interview-vietnam-vjbngibkrus', category: 'interview', shape: 'wide', duration: '1:32', title: '越南学员谈课程与宿舍', text: '越南学员介绍课程、模拟考试、宿舍和三餐，越南语讲述，中文字幕，以学校实际安排为准。', source: 'YouTube vjbNGIBKrUs' },
  { slug: 'interview-saudi-arabia-ku3i34plptk', category: 'interview', shape: 'tall', duration: '3:51', title: '沙特学员结业访谈', text: '沙特学员结业前分享两个月的学习感受和对老师的评价，阿拉伯语访谈，中文字幕。', source: 'YouTube kU3I34PLPTk' },
  { slug: 'event-independence-day-gzcwgx-7adq', category: 'activity', shape: 'tall', duration: '0:37', title: '菲律宾独立日泳池聚餐', text: '菲律宾独立日师生在泳池边聚餐庆祝，无对白，以学校实际安排为准。', source: 'YouTube GZCwGX_7adQ' },
  { slug: 'event-graduation-xsilu5zv-y', category: 'activity', shape: 'tall', duration: '1:02', title: '周五结业典礼', text: '周五结业典礼上学员领证书、致告别辞、表演并合影，配乐无对白，以学校实际安排为准。', source: 'YouTube _XsilU5zV-Y' },
  { slug: 'event-certificate-ceremony-hbinxkdviho', category: 'activity', shape: 'tall', duration: '1:00', title: '周五证书颁发仪式', text: '每周五的证书颁发仪式，学员上台领证书、讲话并合影，英语开场白，中文字幕，以学校实际安排为准。', source: 'YouTube hBinXkdviho' },
  { slug: 'event-graduation-jx-cukm6u4', category: 'activity', shape: 'wide', duration: '2:54', title: '学员结业典礼', text: '学员结业典礼上领取结业证书并合影，以音乐为主，开头一句英语对白配中文字幕，以学校实际安排为准。', source: 'YouTube -jX_cukM6U4' },
  { slug: 'event-halloween-gl9zox2c6tg', category: 'activity', shape: 'wide', duration: '3:24', title: '万圣节变装派对', text: '学员万圣节变装派对，有舞蹈、游戏和电影放映，无对白，以学校实际安排为准。', source: 'YouTube gl9zOX2C6tg' },
  { slug: 'event-christmas-ufd2ydo06au', category: 'activity', shape: 'wide', duration: '2:11', title: '圣诞派对', text: '圣诞派对上学员唱歌、做游戏、交换礼物并合影，无对白，以学校实际安排为准。', source: 'YouTube ufd2YdO06aU' },
  { slug: 'event-mid-autumn-n7tjkq-uwfu', category: 'activity', shape: 'wide', duration: '2:25', title: '越南中秋节活动', text: '越南中秋节活动，学员做灯笼、玩游戏、吃晚餐，配越南语歌曲，无对白，以学校实际安排为准。', source: 'YouTube n7TjKQ-UWFU' },
  { slug: 'event-saudi-day-8vjilgupcmq', category: 'activity', shape: 'wide', duration: '2:38', title: '沙特国庆日活动', text: '学校为沙特国庆日举办的团队游戏和庆祝活动，无对白，以学校实际安排为准。', source: 'YouTube 8vJILguPCmQ' },
  { slug: 'activity-yoga-u88-hncqq7g', category: 'activity', shape: 'wide', duration: '1:34', title: '泳池边瑜伽课', text: '学员在校内泳池边上瑜伽课的实景，无对白，以学校实际安排为准。', source: 'YouTube u88_hncqQ7g' },
  // </official-videos>
];

export const cwaOfficialVideoSrc = (video: CwaOfficialVideo) => `/assets/cwa/videos/${video.slug}.mp4`;
export const cwaOfficialVideoPoster = (video: CwaOfficialVideo) => `/assets/cwa/videos/poster-${video.slug}.jpg`;

export const CWA_VIDEOS: CwaVideo[] = [
  {
    name: 'room-twin', roomId: 'twin', title: '双人间', duration: '0:16', label: 'TWIN ROOM',
    description: '双人间的床位、冰箱和卫浴。', details: ['两人一间', '房内卫浴'],
  },
  {
    name: 'room-triple', roomId: 'triple', title: '三人间', duration: '0:27', label: 'TRIPLE ROOM',
    description: '三人间的床位、衣柜、冰箱和卫浴。', details: ['三人一间', '房内卫浴'],
  },
  {
    name: 'room-quad', roomId: 'quad', title: '四人间', duration: '0:30', label: 'QUAD ROOM',
    description: '四人间的上下铺、书桌、衣柜和卫浴。', details: ['四人一间，上下铺', '房内卫浴'],
  },
];

const room = (file: string) => asset(`rooms/${file}`);
const range = (prefix: string, count: number) => Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`);
const ROOM_SERVICE = '一般每周换床单1次、打扫1次';
const ROOM_HIGHLIGHTS = ['房内有卫浴（马桶、洗手台、淋浴）', '一般配有空调、冰箱、书桌和衣柜', '含每天三餐（周一至周日）'];

const dormRoom = (id: string, label: string, gallery: string[], suitable: string, note: string, bed?: string): PhRoomProfile => ({
  id, label, location: '校内', service: ROOM_SERVICE, suitable, note, highlights: ROOM_HIGHLIGHTS, rateIds: [id],
  ...(bed ? { bed } : {}),
  image: gallery[0], gallery, imageAlt: `CWA${label}实景`,
});

/** Photos come only from CWA's own room folders and show the labelled room type. */
export const CWA_ROOM_PROFILES: PhRoomProfile[] = [
  dormRoom('single', '单人间', [...range('single', 3), 'bath-02'].map(room), '重视隐私的成人', '一人一间。'),
  dormRoom('twin', '双人间', [...range('twin', 5), 'bath-01'].map(room), '朋友同行、一位家长带一个孩子', '两人一间，两张单人床。', '两张单人床'),
  dormRoom('triple', '三人间', [...range('triple', 5), 'bath-01'].map(room), '想控制预算的学生或三人家庭', '三人一间，三张单人床。', '三张单人床'),
  dormRoom('quad', '四人间', [...range('quad', 5), 'bath-01'].map(room), '预算优先的学生', '四人一间，学校设计的梯式上下铺，上铺有独立出入口。', '上下铺'),
];

export const CWA_DORM_RULES = [
  { title: '门禁', text: '成人平日17:00后可外出：周日至周四22:00前回校，周五、周六24:00前；未成年人须由至少一位成人陪同外出，20:00前回校。' },
  { title: '外出与外宿', text: '外出时告诉学校去向；外宿或旅行须提前申请，离校当天中午前获批；未成年人外宿还须监护人同意书。' },
  { title: '出勤', text: '出勤率须达80%以上（病假除外），迟到15分钟以上算缺勤。' },
  { title: '宿舍', text: '男女分楼层；只能在指定区域吸烟；平日早上08:00前把垃圾放到门外。' },
];

/** The school's reference timetable (brochure): eight 50-minute periods; each course fills 4–8 of them. */
export const CWA_SCHEDULE: DailyScheduleRow[] = [
  { time: '06:30–08:00', activity: '早餐', kind: 'meal' },
  { time: '08:00–08:50', activity: '第1节', kind: 'class' },
  { time: '09:00–09:50', activity: '第2节', kind: 'class' },
  { time: '10:00–10:50', activity: '第3节', kind: 'class' },
  { time: '11:00–11:50', activity: '第4节', kind: 'class' },
  { time: '12:00–12:50', activity: '午餐', kind: 'meal' },
  { time: '13:00–13:50', activity: '第5节', kind: 'class' },
  { time: '14:00–14:50', activity: '第6节', kind: 'class' },
  { time: '15:00–15:50', activity: '第7节', kind: 'class' },
  { time: '16:00–16:50', activity: '第8节', kind: 'class' },
  { time: '17:00–17:45', activity: '选修课（周二至周四，自愿登记）', kind: 'activity' },
  { time: '18:00–19:00', activity: '晚餐', kind: 'meal' },
  { time: '19:00–19:50', activity: '课后活动（周一瑜伽，周二、三、五尊巴舞，自愿参加）', kind: 'activity' },
];

const ESL_IDS = ['esl-standard', 'esl-intensive', 'esl-super-intensive'];
const TEST_IDS = ['test-standard', 'test-intensive', 'test-super-intensive'];
const BUSINESS_IDS = ['business-standard', 'business-intensive', 'business-super-intensive'];
const WORKING_HOLIDAY_IDS = ['working-holiday-standard', 'working-holiday-intensive', 'working-holiday-super-intensive'];
export const CWA_COURSE_GROUP_IDS = { esl: ESL_IDS, test: TEST_IDS, business: BUSINESS_IDS, workingHoliday: WORKING_HOLIDAY_IDS } as const;

export const CWA_COURSE_DETAIL_GUIDES: CourseDetailGuide[] = [
  {
    icon: 'tune',
    title: '标准、进阶和密集课程',
    subtitle: '每天4–7节一对一',
    courseIds: [...ESL_IDS, ...TEST_IDS, ...BUSINESS_IDS, ...WORKING_HOLIDAY_IDS],
    facts: [
      { label: '标准', value: '4节一对一 + 2节小组课' },
      { label: '进阶', value: '6节一对一 + 1节小组课' },
      { label: '密集', value: '7节一对一' },
      { label: '每节课', value: '50分钟；小组课一般最多8人' },
    ],
    points: ['四类课程都可选这三种强度；入学分级测试后，由学校安排老师和课表。'],
  },
  {
    icon: 'fact_check',
    title: '考试与水平测试',
    subtitle: '按学校安排参加',
    courseIds: [...ESL_IDS, ...TEST_IDS, ...BUSINESS_IDS],
    facts: [
      { label: '考试英语', value: '雅思、托福、托业学生一般每周四19:00参加模拟考试（约2小时，口语在一对一课上考）' },
      { label: '一般英语和商务', value: '一般在第4周的周四有水平测试' },
      { label: '参加', value: '除生病等情况外须参加' },
    ],
    points: ['CWA没有保分课程。'],
  },
  {
    icon: 'work_history',
    title: '轻工作度假 Workcation Light',
    subtitle: '每天3节一对一',
    courseIds: [CWA_WORKCATION_COURSE_ID],
    facts: [
      { label: '课时', value: '每天3节一对一' },
      { label: '开课时间', value: '仅淡季：4–6月、9月–次年1月' },
      { label: '内容', value: '一般英语' },
    ],
    points: ['整段课程都须在淡季内，报价器会检查日期。'],
  },
  {
    icon: 'family_restroom',
    title: '孩子与陪读家长',
    subtitle: '5岁起可入学',
    courseIds: ESL_IDS,
    facts: [
      { label: '入学年龄', value: '5岁起；5–15岁须由监护人陪同，16–17岁可单独就读' },
      { label: '分龄', value: '学校按儿童（5–11岁）和青少年（12–17岁）安排' },
      { label: '家长只住宿', value: '2027年每4周：四人间700、三人间800、双人间900、单人间1,400美元' },
    ],
    points: ['家长只住宿同样含每天三餐；网页报价器暂不计算，请联系顾问报价。'],
  },
  {
    icon: 'rule',
    title: '上课规定',
    subtitle: '所有课程',
    facts: [
      { label: '出勤', value: '出勤率须达80%以上（病假除外），迟到15分钟以上算缺勤' },
      { label: '教材', value: '入学时学校免费提供一本教材，之后换书或加购须自费' },
      { label: '选修课', value: '一般周二至周四17:00–17:45，当天16:00前登记' },
      { label: '换课', value: '到校后换课收1,000比索' },
    ],
    points: ['菲律宾节假日停课，见2027年假期表。'],
  },
];

const FIRST_DAY = [
  { label: '08:00', value: '一楼大厅集合（带护照和黑色笔）' },
  { label: '上午', value: '新生说明会、校园导览、介绍洗衣店' },
  { label: '中午前后', value: '去SM City换钱、买日用品，回校缴费、交护照' },
  { label: '下午', value: '午餐后英语分级测试' },
];

export const CWA_PRACTICAL_GUIDES: CampusPracticalGuide[] = [
  { icon: 'event', eyebrow: 'FIRST DAY', title: '到校第一天（周一）', facts: FIRST_DAY, note: '第一天不上正式课程，到校学杂费当天缴清。入境和签证材料由思达启航顾问逐项帮你核对。' },
  {
    icon: 'restaurant',
    eyebrow: 'MEALS & HOURS',
    title: '用餐与开放时间',
    facts: [
      { label: '三餐', value: '每天自助餐，含周末和节假日；一般早餐06:30–08:00、午餐11:00–13:00、晚餐17:00–19:00' },
      { label: '自习室', value: '平日05:00–24:00，周末08:00–24:00' },
      { label: '泳池', value: '平日18:00–20:00，周末09:00–16:00' },
      { label: '健身房', value: '每天06:00–22:00（须脱鞋）' },
    ],
    note: '以上是学校的一般安排，可能调整，以学校通知为准。',
  },
  {
    icon: 'cleaning_services',
    eyebrow: 'SCHOOL SERVICES',
    title: '清洁、洗衣与看病',
    facts: [
      { label: '床单与打扫', value: '一般每周换床单1次、打扫1次' },
      { label: '洗衣', value: '学校附近有合作洗衣店，步行约3–5分钟，自付' },
      { label: '看病', value: '医务室护士一般平日07:00–16:00在校，医生平日10:00–11:00；校内问诊500比索' },
      { label: '安全', value: '学校24小时有保安' },
    ],
    note: '吹风机可在一楼办公室租借：押金1,500比索（退房时退还），租金每周100比索或每月400比索。',
  },
  {
    icon: 'payments',
    eyebrow: 'OTHER FEES',
    title: '其他收费',
    facts: [
      { label: '额外住宿', value: '每晚2,000比索（入学前一晚或课程结束后），视空房而定' },
      { label: '换课', value: '到校后换课1,000比索' },
      { label: '教材', value: '第一本免费，之后每本约1,000–1,800比索' },
    ],
    note: '到校学杂费在入学说明会时用比索缴纳，请保留收据。',
  },
];

/**
 * The school's 2027 holiday calendar, listed as the school wrote it (user decision 2026-12-03: copy the school's
 * table as it is). The list page gives every named day, weekend days included; Feb 25 is the school's special working
 * day; Aug 6 and Sep 9 are circled only on the month grid, without a name; the two Eid days are TBA (footnote).
 */
export const CWA_HOLIDAY_CALENDARS: HolidayCalendar[] = [
  {
    year: 2027,
    label: '规划2027年入学时优先查看',
    months: [
      { month: 1, holidays: [{ day: '1日', name: '元旦' }] },
      {
        month: 2,
        holidays: [
          { day: '6日', name: '春节' },
          { day: '25日', name: 'EDSA人民力量革命纪念日（学校标为特别上课日）' },
        ],
      },
      {
        month: 3,
        holidays: [
          { day: '25日', name: '濯足节' },
          { day: '26日', name: '耶稣受难日' },
          { day: '27日', name: '黑色星期六' },
        ],
      },
      { month: 4, holidays: [{ day: '9日', name: '勇士日' }] },
      { month: 5, holidays: [{ day: '1日', name: '劳动节' }] },
      { month: 6, holidays: [{ day: '12日', name: '独立日' }] },
      {
        month: 8,
        holidays: [
          { day: '6日', name: '学校假日' },
          { day: '21日', name: '尼诺伊·阿基诺纪念日' },
          { day: '30日', name: '国家英雄日' },
        ],
      },
      { month: 9, holidays: [{ day: '9日', name: '学校假日' }] },
      {
        month: 11,
        holidays: [
          { day: '1日', name: '万圣节' },
          { day: '2日', name: '万灵节' },
          { day: '30日', name: '博尼法西奥日' },
        ],
      },
      {
        month: 12,
        holidays: [
          { day: '8日', name: '圣母无原罪瞻礼' },
          { day: '24日', name: '平安夜' },
          { day: '25日', name: '圣诞节' },
          { day: '30日', name: '黎刹日' },
          { day: '31日', name: '年末最后一天' },
        ],
      },
    ],
  },
];

export const CWA_HOLIDAY_FOOTNOTE =
  '开斋节和宰牲节学校写为待定，日期以官方公布为准；8月6日和9月9日在学校月历上标为假日，学校未写名称。';

export const CWA_FAQS: FaqItem[] = [
  { question: '网页报价是哪一年的价格？', answer: '学校2026年和2027年价格表的课程和住宿价格相同，报价器按这个价格计算。到校学杂费按入学日期：2027年1月3日起入学按学校2027年标准，此前入学按2026年标准。' },
  { question: 'CWA有旺季附加费吗？', answer: '有。2027/07/04–08/28期间的学习周每周加收60美元，课程和住宿重叠的周只收一次，不参与折扣。报价器会按你的日期自动计算。' },
  { question: '报名有什么优惠？', answer: '学校长期报名折扣全年适用（课程报满8周减20美元，最多24周减100美元）；淡季入学另有学校淡季优惠（4周减300美元，最多24周减2,050美元，报满8周免注册费），两者可以叠加。2027/05/30–08/22入学不参加淡季优惠。报价器会按入学日期和课程周数自动扣除。' },
  { question: 'CWA的管理严格吗？', answer: '有门禁：成人周日至周四22:00前回校，周五、周六24:00前；未成年人须由成人陪同外出，20:00前回校。出勤率须达80%以上。' },
  { question: '家长可以只陪读不上课吗？', answer: '可以只住宿：2027年每4周四人间700、三人间800、双人间900、单人间1,400美元，含每天三餐。网页报价器暂不计算，请联系顾问报价。' },
  { question: '页面上的报价包含全部费用吗？', answer: '学校费用包含注册费、课程费和住宿费，并自动扣除长期报名折扣、加上暑期旺季附加费；到校学杂费单独列出。两者分开显示，不相加。' },
  { question: '思达启航会协助签证和入境吗？', answer: '会。通过思达启航报名，顾问会免费协助菲律宾入境和签证相关手续，你只需要按顾问指引准备个人资料。' },
];

export const CWA_FINAL_CTA_BADGES = ['免费选校建议', '确认空房和价格', '签证与入境协助'];

/**
 * Offer cards above the quote. The off-season offer is the school's flyer (user decision 2026-12-03: stacks with the
 * long-term discount, runs through 2027, no offer for arrivals in the CPILS-dated peak); each card hides itself when
 * its rules are switched off, and the off-season card from its end date.
 */
export const CWA_OFFERS: PhOfferCard[] = [
  {
    icon: 'eco', title: '学校淡季优惠', amount: '4周起减300美元',
    text: '2027/05/29前或2027/08/29–12/31入学、课程报满4周；报满8周另免注册费，毕业后学校赠送5节线上课。2027/05/30–08/22入学不参加。',
    detail: '4周减300 · 8周650 · 12周1,000 · 16周1,350 · 20周1,700 · 24周2,050美元',
    until: '2027-12-27', promotionIds: [...CWA_OFF_SEASON_RULE_IDS],
  },
  {
    icon: 'event_repeat', title: '长期报名折扣', amount: '8周起减20美元',
    text: '学校价格表的长期报名折扣，全年适用，按课程总周数计算，可与淡季优惠叠加。',
    detail: '8周减20 · 12周40 · 16周60 · 20周80 · 24周100美元',
    promotionIds: [CWA_LONG_TERM_RULE_ID],
  },
];
