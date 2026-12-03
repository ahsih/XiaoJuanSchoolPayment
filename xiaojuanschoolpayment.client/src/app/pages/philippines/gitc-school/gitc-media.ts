// Photos and videos of the two GITC College pages, all from the school's own Google Drive folder (read 2026-11-30)
// and checked for contact details, other companies' marks and student documents (see docs/gitc-source-2026-11-30.md).
// Files are in public/assets/gitc-iloilo/ and public/assets/gitc-cebu/. Keep it pure data.
import type { GalleryImage } from '../cia-school/cia-page-content';
import type { PhAlbumCategory, PhRoomProfile } from '../school-page/ph-school-profile';
import type { GitcCampus } from './gitc-content-config';

export interface GitcVideo {
  name: string;
  title: string;
  description: string;
  duration: string;
  orientation: 'landscape' | 'portrait';
  /** Hero album group. */
  topic: string;
}

export const gitcVideoSrc = (campus: GitcCampus, video: GitcVideo) => `/assets/gitc-${campus}/videos/${video.name}.mp4`;
export const gitcVideoPoster = (campus: GitcCampus, video: GitcVideo) => `/assets/gitc-${campus}/videos/poster-${video.name}.jpg`;

const iloilo = (file: string) => `assets/gitc-iloilo/${file}.webp`;

/**
 * Iloilo: the school's intro video had six shots cut (a third-party web address on a smart board, the college's
 * website and phone on a TV ticker, a classroom with wall maps, a projected flyer with "best school" wording and
 * contacts, two Mega World room shots with another company's watermark). The consultant's greeting and a student's
 * IELTS feedback video are held back until the user has listened to them (scratchpad held-media, not published).
 */
const ILOILO_VIDEOS: GitcVideo[] = [
  {
    name: 'campus-intro', title: '伊洛伊洛校区介绍（2026年）', duration: '3:32', orientation: 'landscape', topic: '校园',
    description: '学院主楼、教室和课堂、图书馆，以及Avida、Mega World、SMDC和One Spatial公寓的楼栋、泳池、健身房和房间。',
  },
  {
    name: 'campus-header', title: '学院主楼和Avida公寓泳池（2025年）', duration: '0:13', orientation: 'landscape', topic: '校园',
    description: '学院主楼和前庭花园，然后是Avida公寓小区的泳池。',
  },
];

/** Iloilo photos; condos are labelled by building only, because no source names the room type in a photo. */
const ILOILO_GALLERY: GalleryImage[] = [
  { category: '校园', title: 'GITC学院主楼', description: '学院主楼正门，门楣上有学院的英文名称。', src: iloilo('campus/college-building') },
  { category: '校园', title: '学院主楼全景', description: '从侧前方看三层的学院主楼。', src: iloilo('campus/building-wide') },
  { category: '校园', title: '校园前庭花园', description: '从楼上俯看校园前庭的花坛和车道。', src: iloilo('campus/garden-aerial') },
  { category: '校园', title: '学院的当地大学生', description: '穿校服的菲律宾大学生和老师在主楼门口合影；语言中心和他们在同一栋楼上课。', src: iloilo('campus/local-students') },
  { category: '校园', title: '当地大学生的电脑课', description: '穿校服的当地大学生在教室里用笔记本电脑上课。', src: iloilo('campus/local-students-class') },
  { category: '教室', title: '一对一课', description: '老师和学生在一对一小隔间里上课。', src: iloilo('class/one-to-one') },
  { category: '教室', title: '小组课', description: '几名学生围坐着和老师做小组讨论。', src: iloilo('class/group-class') },
  { category: '教室', title: '雅思小组课', description: '老师在白板前讲解雅思口语题。', src: iloilo('class/ielts-group-class') },
  { category: '教室', title: '小班课', description: '老师给两名学生上小班课。', src: iloilo('class/small-group-class') },
  { category: '教室', title: '托业模考', description: '学生在大教室里单人单桌参加托业模拟考试。', src: iloilo('class/toeic-practice-test') },
  { category: '教室', title: '月考', description: '每月最后一个周五的全校月考。', src: iloilo('class/monthly-test') },
  { category: '住宿', title: 'One Spatial 公寓泳池', description: 'One Spatial 小区的室外泳池。', src: iloilo('condo/one-spatial-pool') },
  { category: '住宿', title: 'One Spatial 公寓健身房', description: '临窗的健身房，有跑步机和椭圆机。', src: iloilo('condo/one-spatial-gym') },
  { category: '住宿', title: 'One Spatial 两房公寓客厅', description: '两房户型的客厅和餐桌，可见两间卧室的门。', src: iloilo('condo/one-spatial-living') },
  { category: '住宿', title: 'One Spatial 公寓厨房', description: '公寓里的厨房，有电磁炉、电饭锅、电水壶和微波炉。', src: iloilo('condo/one-spatial-kitchen') },
  { category: '住宿', title: 'Avida 公寓泳池', description: 'Avida 小区中庭的泳池。', src: iloilo('condo/avida-pool') },
  { category: '住宿', title: 'Avida 公寓泳池（俯视）', description: '从高处看 Avida 小区的泳池和草坪。', src: iloilo('condo/avida-aerial-pool') },
  { category: '住宿', title: 'Avida 公寓健身房', description: '落地窗健身房，有跑步机、单车和力量器械。', src: iloilo('condo/avida-gym') },
  { category: '住宿', title: 'Avida 公寓Studio套房', description: 'Avida 的一间Studio套房，房间布置以学校安排为准。', src: iloilo('condo/avida-studio') },
  { category: '住宿', title: 'Avida 公寓小厨房', description: '套房里的小厨房，有水槽、电磁炉、微波炉和小冰箱。', src: iloilo('condo/avida-kitchenette') },
  { category: '住宿', title: 'SMDC 公寓小区', description: 'SMDC 公寓小区的入口和楼群；价格须由学校查询后报价。', src: iloilo('condo/smdc-towers') },
  { category: '住宿', title: 'SMDC 公寓泳池', description: '被公寓楼环绕的泳池。', src: iloilo('condo/smdc-pool') },
  { category: '住宿', title: 'SMDC 公寓大堂', description: '公寓楼大堂的休息区和前台。', src: iloilo('condo/smdc-lobby') },
  { category: '住宿', title: 'SMDC 公寓Studio套房', description: 'SMDC 的一间Studio套房，房间布置以学校安排为准。', src: iloilo('condo/smdc-unit') },
  { category: '住宿', title: 'Mega World 公寓大楼', description: 'Mega World 的公寓大楼；价格须由学校查询后报价。', src: iloilo('condo/megaworld-palladium') },
  { category: '住宿', title: 'Mega World 公寓泳池', description: '公寓楼旁的室外泳池。', src: iloilo('condo/megaworld-pool') },
  { category: '住宿', title: 'Mega World 公寓健身房', description: '有器械和跑步机的公寓健身房。', src: iloilo('condo/megaworld-gym') },
  { category: '住宿', title: 'Mega World 公寓房间', description: 'Mega World 的一间公寓房间，房间布置以学校安排为准。', src: iloilo('condo/megaworld-unit') },
  { category: '设施', title: '图书馆', description: '学院图书馆，书架环绕，中间是长桌。', src: iloilo('campus/library') },
  { category: '设施', title: '图书馆阅读区', description: '在图书馆书架前看书。', src: iloilo('campus/library-reading') },
  { category: '设施', title: '自习和休息大厅', description: '明亮的大厅里有长桌，学生在这里自习和休息。', src: iloilo('campus/study-hall') },
  { category: '设施', title: '走廊座位', description: '教学楼外侧长廊上的桌椅。', src: iloilo('campus/veranda-cafe') },
  { category: '设施', title: '伊洛伊洛高尔夫球场', description: '学校可安排高尔夫课和下场，费用另计。', src: iloilo('activity/golf-course') },
  { category: '设施', title: '博物馆参观（2026年8月）', description: '学生参观伊洛伊洛的一家海事历史博物馆后合影。', src: iloilo('activity/museum-group') },
  { category: '设施', title: '博物馆参观', description: '学生在博物馆里看纺织展品。', src: iloilo('activity/museum-tour') },
];

const CONDO_SERVICE = '含一日三餐和到学校的免费接驳车；水电按实际用量另付';

/** Condo profiles by building: each opens from that building's room price cards (rateIds). */
const ILOILO_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'one-spatial', label: 'One Spatial 公寓', location: '校外', service: CONDO_SERVICE,
    suitable: '想控制预算、或和朋友家人同住的学生',
    note: '照片是One Spatial的泳池、健身房和两房户型，实际房间由学校按所订房型安排。',
    image: iloilo('condo/one-spatial-living'),
    gallery: ['condo/one-spatial-living', 'condo/one-spatial-kitchen', 'condo/one-spatial-pool', 'condo/one-spatial-gym'].map(iloilo),
    imageAlt: 'GITC伊洛伊洛One Spatial公寓实景',
    rateIds: ['os-single-a', 'os-single-b', 'os-twin'],
  },
  {
    id: 'avida', label: 'Avida 公寓', location: '校外', service: CONDO_SERVICE,
    suitable: '想住Studio套房、泳池更大的学生',
    note: '照片是Avida的Studio套房、厨房、泳池和健身房，实际房间由学校按所订房型安排。',
    image: iloilo('condo/avida-studio'),
    gallery: ['condo/avida-studio', 'condo/avida-kitchenette', 'condo/avida-pool', 'condo/avida-aerial-pool', 'condo/avida-gym'].map(iloilo),
    imageAlt: 'GITC伊洛伊洛Avida公寓实景',
    rateIds: ['avida-single', 'avida-twin'],
  },
];

const cebu = (file: string) => `assets/gitc-cebu/${file}.webp`;

/**
 * Cebu: the intro video had two cuts (a developer's sign and a dish printed with a restaurant chain's name); the dorm
 * and condo tours are excerpts of the school's 18-minute accommodation video with its web-address watermark blurred;
 * the activity video's boat name is mosaicked. Photos: a sticker, a QR code and a fridge brand are mosaicked; the
 * sauna photo is left out because the school's own photos show its panel taped "BROKEN" (2025-07).
 */
const CEBU_VIDEOS: GitcVideo[] = [
  {
    name: 'campus-intro', title: '宿务校区介绍（2025年）', duration: '1:00', orientation: 'landscape', topic: '校园',
    description: '校园外景、大厅、一对一和小组教室、胶囊宿舍、休息区、化妆间、校外公寓和餐食。',
  },
  {
    name: 'group-class-game', title: '互动小组课（2025年）', duration: '0:30', orientation: 'landscape', topic: '课堂',
    description: '老师带学生在教学区做猜词互动游戏。',
  },
  {
    name: 'one-to-one-class-zone', title: '一对一教室区（2025年）', duration: '0:45', orientation: 'portrait', topic: '课堂',
    description: '从教学区入口走进一对一教室区，看走廊和小教室。',
  },
  {
    name: 'capsule-dorm-tour', title: '校内胶囊宿舍实拍（2026年）', duration: '1:18', orientation: 'landscape', topic: '住宿',
    description: '宿舍休息区、胶囊走廊、刷卡开门、胶囊床位内部和宿舍大堂。',
  },
  {
    name: 'off-campus-condo-tour', title: '校外公寓和酒店实拍（2026年）', duration: '1:45', orientation: 'landscape', topic: '住宿',
    description: 'Mangrove Residence公寓的房间、双床房和大堂，以及Sebastien Hotel的双床房和泳池；具体住处由学校安排。',
  },
  {
    name: 'cebu-activities', title: '宿务周末活动（2025年）', duration: '1:00', orientation: 'portrait', topic: '活动',
    description: '学生出海、坐香蕉船、玩高空滑索、溪谷探险、浮潜和潜水的片段；活动自愿参加、费用自付。',
  },
];

const CEBU_GALLERY: GalleryImage[] = [
  { category: '校园', title: '宿务校区外景', description: '平房式的教学楼和门前草坪，路边立着学校的校牌。', src: cebu('campus/campus-view') },
  { category: '校园', title: '教学楼正门', description: '教学楼正门，窗上贴着学校标志。', src: cebu('campus/campus-building') },
  { category: '校园', title: '大厅和前台', description: '学校大厅的前台和等候座椅。', src: cebu('campus/lobby-reception') },
  { category: '教室', title: '一对一课', description: '老师和学生在一对一小教室里上课。', src: cebu('class/one-to-one-class-1') },
  { category: '教室', title: '一对一课', description: '老师在一对一小教室里带学生看教材。', src: cebu('class/one-to-one-class-2') },
  { category: '教室', title: '一对一教室区', description: '一对一教室区的走廊，两侧是编号的小教室。', src: cebu('class/one-to-one-zone') },
  { category: '教室', title: '小组课教室', description: '小组课教室，有长桌和白板。', src: cebu('class/group-classroom') },
  { category: '教室', title: '小组课教室走廊', description: '小组课教室所在的走廊，墙边有座椅。', src: cebu('class/group-class-hallway') },
  { category: '教室', title: '互动小组课', description: '老师带学生在教学区休息厅做课堂互动游戏。', src: cebu('class/interactive-group-class') },
  { category: '教室', title: '教学区休息厅', description: '教学区入口的休息厅，摆有沙发和长凳。', src: cebu('class/academy-lounge') },
  { category: '教室', title: '入学分级测试：笔试', description: '新生在餐厅区域的桌边做入学分级笔试。', src: cebu('class/level-test-written') },
  { category: '教室', title: '入学分级测试：口语', description: '老师和新生一对一做口语分级面试。', src: cebu('class/level-test-interview') },
  { category: '住宿', title: '校内单人胶囊（内部）', description: '胶囊床位内部，床铺对着带灯的窗口和控制面板。', src: cebu('dorm/capsule-room-front') },
  { category: '住宿', title: '校内单人胶囊（内部）', description: '从另一个角度看胶囊床位内部。', src: cebu('dorm/capsule-room-wide') },
  { category: '住宿', title: '胶囊宿舍走廊', description: '走廊两侧是上下两层排列的胶囊床位。', src: cebu('dorm/capsule-corridor') },
  { category: '住宿', title: '校外公寓房间', description: '学校资料里的一间校外公寓房间，有一张大床、沙发和窗边桌椅；具体房间由学校安排。', src: cebu('dorm/condo-studio') },
  { category: '住宿', title: '校外公寓双床房', description: '学校资料里的校外公寓双床房，两张床和小餐桌。', src: cebu('dorm/condo-twin') },
  { category: '住宿', title: '校外公寓大堂', description: '校外公寓楼里的大堂休息区。', src: cebu('dorm/condo-lounge') },
  { category: '餐厅', title: '学生餐厅', description: '学生在餐厅排队取餐和用餐。', src: cebu('dining/dining-hall') },
  { category: '餐厅', title: '午餐取餐台', description: '午餐取餐台上的汤、米饭和几道菜；菜色每天更换。', src: cebu('dining/lunch-buffet') },
  { category: '餐厅', title: '午餐打饭', description: '学生排队取餐，工作人员在旁分餐。', src: cebu('dining/lunch-serving') },
  { category: '餐厅', title: '午餐', description: '一份午餐：米饭、炒菜、汤和西瓜。', src: cebu('dining/lunch-tray') },
  { category: '餐厅', title: '早餐', description: '一份早餐：麦片、吐司、香蕉、汤和饮料。', src: cebu('dining/breakfast-tray') },
  { category: '餐厅', title: '和老师一起吃饭', description: '学生和老师在餐厅同桌吃饭（营地项目期间拍摄）。', src: cebu('dining/meal-with-teacher') },
  { category: '设施', title: '休息区', description: '阶梯式休息区，有地毯、懒人沙发和小桌。', src: cebu('facility/resting-area') },
  { category: '设施', title: '校内小卖部', description: '校内小卖部的饮料柜和零食货架。', src: cebu('facility/canteen') },
  { category: '设施', title: '淋浴间', description: '宿舍共用的淋浴间，走廊两侧是独立淋浴隔间。', src: cebu('facility/shower-room') },
  { category: '设施', title: '储物柜和洗手台', description: '宿舍共用的储物柜和洗手台。', src: cebu('facility/locker-room') },
  { category: '设施', title: '化妆间', description: '带灯镜的梳妆隔间。', src: cebu('facility/powder-room') },
  { category: '设施', title: '乘船出海', description: '学生周末出海；活动自愿参加、费用自付。', src: cebu('activity/island-hopping-boat') },
  { category: '设施', title: '香蕉船', description: '学生穿救生衣坐香蕉船。', src: cebu('activity/banana-boat') },
  { category: '设施', title: '潜水体验', description: '学生戴面镜和呼吸器准备潜水。', src: cebu('activity/scuba-diving') },
  { category: '设施', title: '高空滑索', description: '学生戴头盔体验高空滑索。', src: cebu('activity/zipline') },
  { category: '设施', title: '溪谷探险', description: '学生穿救生衣在峡谷溪流里合影。', src: cebu('activity/canyoneering') },
];

const CEBU_ROOM_PROFILES: PhRoomProfile[] = [
  {
    id: 'campus-capsule', label: '校内单人胶囊', location: '校内', service: '含一日三餐；淋浴间、洗手台和储物柜共用',
    suitable: '预算有限、又想要自己独立床位空间的学生',
    note: '每人一个独立胶囊床位，不是独立房间。照片是胶囊内部、走廊和共用的淋浴间、储物柜；看不出标准和加大的区别，具体胶囊由学校安排。',
    image: cebu('dorm/capsule-room-front'),
    gallery: ['dorm/capsule-room-front', 'dorm/capsule-room-wide', 'dorm/capsule-corridor', 'facility/shower-room', 'facility/locker-room'].map(cebu),
    imageAlt: 'GITC宿务校区校内胶囊宿舍实景',
    rateIds: ['campus-regular', 'campus-big'],
  },
  {
    id: 'condo', label: '校外公寓', location: '校外', service: '含一日三餐和校车接送；水电按实际用量另付',
    suitable: '想要独立房间，或和朋友同住的学生',
    note: '照片是学校资料里的校外公寓房间和大堂；具体公寓和房间由学校安排。',
    image: cebu('dorm/condo-studio'),
    gallery: ['dorm/condo-studio', 'dorm/condo-twin', 'dorm/condo-lounge'].map(cebu),
    imageAlt: 'GITC宿务校区校外公寓实景',
    rateIds: ['condo-single', 'condo-twin'],
  },
];

export const GITC_VIDEO_TOPICS: Readonly<Record<GitcCampus, readonly string[]>> = {
  iloilo: ['校园'],
  cebu: ['校园', '课堂', '住宿', '活动'],
};

export const GITC_VIDEOS: Readonly<Record<GitcCampus, readonly GitcVideo[]>> = {
  iloilo: ILOILO_VIDEOS,
  cebu: CEBU_VIDEOS,
};

export const GITC_GALLERY_IMAGES: Readonly<Record<GitcCampus, GalleryImage[]>> = {
  iloilo: ILOILO_GALLERY,
  cebu: CEBU_GALLERY,
};

export const GITC_HERO_CATEGORIES: Readonly<Record<GitcCampus, readonly PhAlbumCategory[]>> = {
  iloilo: ['校园', '教室', '住宿'],
  cebu: ['校园', '住宿', '设施'],
};

export const GITC_ALBUM_DESCRIPTIONS: Readonly<Record<GitcCampus, Record<PhAlbumCategory, string>>> = {
  iloilo: { 校园: '学院主楼、前庭花园和当地大学生', 教室: '一对一、小组课和模考', 住宿: 'One Spatial、Avida、SMDC和Mega World公寓', 餐厅: '', 设施: '图书馆、自习大厅和课外活动' },
  cebu: { 校园: '校园外景、大厅和前台', 教室: '一对一、小组教室和分级测试', 住宿: '校内胶囊宿舍和校外公寓', 餐厅: '学生餐厅和三餐', 设施: '休息区、共用淋浴和储物柜、周末活动' },
};

export const GITC_ROOM_PROFILES: Readonly<Record<GitcCampus, PhRoomProfile[]>> = {
  iloilo: ILOILO_ROOM_PROFILES,
  cebu: CEBU_ROOM_PROFILES,
};

/** A video of exactly one room profile's room type opens that profile's album (user rule 2026-11-21). */
export const GITC_ROOM_VIDEOS: Readonly<Record<GitcCampus, Readonly<Record<string, GitcVideo>>>> = {
  iloilo: {},
  cebu: { 'campus-capsule': CEBU_VIDEOS.find(video => video.name === 'capsule-dorm-tour')! },
};
