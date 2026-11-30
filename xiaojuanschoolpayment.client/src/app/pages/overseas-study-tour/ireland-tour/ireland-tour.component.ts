import { Component } from '@angular/core';
import { StudyTourPageContentComponent } from '../page-content/study-tour-page-content.component';

@Component({
  selector: 'app-ireland-tour',
  standalone: true,
  imports: [StudyTourPageContentComponent],
  templateUrl: './ireland-tour.component.html',
})
export class IrelandTourComponent {
  readonly page = {
    title: '爱尔兰游学',
    englishTitle: 'Ireland Study Tour',
    keywords: '英语环境、欧洲文化、大学参访、短期体验、后续留学',
    heroImage:
      'https://images.unsplash.com/photo-1590089415225-401ed6f9db8e?auto=format&fit=crop&w=1200&q=80',
    intro:
      '爱尔兰游学适合希望体验欧洲英语环境、建立爱尔兰留学兴趣，并为后续本科、硕士或语言课程做铺垫的学生。Education in Ireland 强调爱尔兰兼具教育、职业机会和生活体验。',
    highlights: [
      { value: '英语', label: '欧洲英语国家，适合语言和文化体验' },
      { value: '衔接', label: '可自然连接爱尔兰本科、硕士和语言课程咨询' },
      { value: '体验', label: '城市、校园和自然文化内容丰富' },
    ],
    cardsTitle: '爱尔兰游学重点',
    cards: [
      {
        icon: 'language',
        title: '真实英语环境',
        text: '课堂、住宿、城市活动和校园参访都围绕英语沟通展开，适合提升开口信心。',
      },
      {
        icon: 'school',
        title: '留学认知铺垫',
        text: '可加入大学参访、专业介绍和学生生活体验，帮助学生判断是否适合长期留学。',
      },
      {
        icon: 'travel_explore',
        title: '欧洲文化体验',
        text: '适合安排都柏林、科克、高威等城市内容，结合历史、文学、音乐和自然景观。',
      },
      {
        icon: 'route',
        title: '后续升学衔接',
        text: '对爱尔兰感兴趣的学生可继续咨询语言课程、本科申请、硕士申请或半工半读方向。',
      },
    ],
    checklistTitle: '适合什么学生',
    checklist: [
      '希望先短期体验爱尔兰，再决定是否长期留学。',
      '重视英语环境，同时希望感受欧洲生活和文化。',
      '家长希望通过游学观察孩子海外适应能力。',
      '后续可能衔接爱尔兰院校申请、语言课程或夏校项目。',
    ],
    schools: [
      {
        name: 'Babel Academy of English（都柏林）',
        route: '/overseas-study-tour/ireland/babel-academy-of-english',
        image: '/assets/babel/school-entrance.webp',
        text: '都柏林市中心语言学校，每班最多16人；有每周一开课的成人短期课程和18岁以上25周半工半读。',
        tags: ['成人17岁以上', '每周一开课', '半工半读', '在线报价'],
      },
      {
        name: 'ATC Language Schools（布雷／都柏林）',
        route: '/overseas-study-tour/ireland/atc-language-schools',
        image: '/assets/atc/bray-aerial.webp',
        text: '1973年创办的爱尔兰语言学校，海边小镇布雷和都柏林市中心两个校区；成人英语课程1周起报、每周一开课，25周课程可半工半读。',
        tags: ['成人16／17岁起', '1周起报', '寄宿家庭／学校公寓', '25周半工半读'],
      },
      {
        name: 'Emerald Cultural Institute（都柏林）',
        route: '/overseas-study-tour/ireland/emerald-cultural-institute',
        image: '/assets/emerald/campus-street.webp',
        text: '都柏林南城维多利亚式宅邸里的语言学校，2026年进入首批TrustEd Ireland质量标章名单；成人英语课程1周起报、每周一开课，25–35周学年课程可半工半读。',
        tags: ['18岁以上', '1周起报', '寄宿家庭／学生宿舍', '学年课程半工半读'],
      },
    ],
    sources: [
      { label: 'Education in Ireland', url: 'https://www.educationinireland.com/en/' },
      { label: 'Education in Ireland - Living in Ireland', url: 'https://www.educationinireland.com/en/living-in-ireland/' },
      { label: 'Irish Immigration', url: 'https://www.irishimmigration.ie/coming-to-study-in-ireland/' },
    ],
  };
}
