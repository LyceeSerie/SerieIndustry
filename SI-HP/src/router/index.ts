import { createRouter, createWebHashHistory } from 'vue-router'
import { t } from '../i18n/ui-text.mjs'
import { applyBandMetadata, applyPageMetadata, seoConfig } from '../seo'
import bandIcon from '../assets/VBDLogo.png'
const defaultTitle = document.title
const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }))
const defaultIcon = favicon.href
const defaultIconType = favicon.type
import WorksPage from '../views/WorksPage.vue'
import BoothPage from '../views/BoothPage.vue'
import ContactPage from '../views/ContactPage.vue'
import TouPage from '../views/TouPage.vue'
import YoutubePage from '../views/YoutubePage.vue'
import FormPage from '../views/FormPage.vue'
import TopPage from '../views/TopPage.vue'
import PrivacyPage from '../views/PrivacyPage.vue'
import SchedulePage from '../views/SchedulePage.vue'
import BandEventDetailPage from '../views/BandEventDetailPage.vue'
import BandEventsPage from '../views/BandEventsPage.vue'
import VRCBandDBPage from '../views/VRCBandDBPage.vue'

const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(to, from, savedPosition) {
    if (to.name === 'BandRecruitmentDirectory' && from.name === to.name) return savedPosition || false
    if ([to.name, from.name].some(name=>name==='BandRecruitmentDetail'||name==='BandRecruitmentDirectory')) return savedPosition || { top: 0 }
    if (to.name === 'VRCBandDB' && from.name === 'VRCBandDB') return savedPosition || { top: 0 }
  },
  routes: [
    { path: '/', name: 'Top', component: TopPage },
    { path: '/privacy', name: 'Privacy', component: PrivacyPage },
    { path: '/works', name: 'Works', component: WorksPage },
    { path: '/booth', name: 'Booth', component: BoothPage },
    { path: '/contact', name: 'Contact', component: ContactPage },
    { path: '/tou', name: 'Tou', component: TouPage },
    { path: '/mov', name: 'Youtube', component: YoutubePage },
    { path: '/form', name: 'Form', component: FormPage },
    { path: '/schedule', name: 'Schedule', component: SchedulePage },
    { path: '/VRCBandDB/events/:eventId', name: 'BandEventDetail', component: BandEventDetailPage },
    { path: '/VRCBandDB/events', name: 'BandEvents', component: BandEventsPage },
    { path: '/VRCBandDB/recruitment', name: 'BandRecruitmentDirectory', component: () => import('../views/BandRecruitmentDirectoryPage.vue') },
    { path: '/VRCBandDB/recruitment/:bandId', name: 'BandRecruitmentDetail', component: () => import('../views/BandRecruitmentDetailPage.vue') },
    { path: '/VRCBandDB', name: 'VRCBandDB', component: VRCBandDBPage },

    // 404 対策
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

router.afterEach(to => {
  const bandPage = to.path === '/VRCBandDB' || to.path.startsWith('/VRCBandDB/')
  if (to.name === 'VRCBandDB') applyBandMetadata()
  else if (to.name === 'BandRecruitmentDirectory') applyPageMetadata({title:t('recruitment.directory')+'｜'+t('brand.name'),description:t('recruitment.recruitingBands')+'・'+t('recruitment.availableMusicians')})
  else if (to.name === 'BandRecruitmentDetail') applyPageMetadata({title:t('recruitment.detailTitle')+'｜'+t('brand.name'),description:t('recruitment.detail')})
  else if (bandPage) applyPageMetadata({title:t('brand.name'),description:'VRC BAND DB.の公開イベントカレンダー。ライブ予定を日・週・月表示で確認できます。'})
  else applyPageMetadata({title:defaultTitle,description:seoConfig.siteDescription,image:seoConfig.origin+seoConfig.siteImage,...(to.path==='/'?{path:'/'}:{})})
  favicon.href = bandPage ? bandIcon : defaultIcon
  favicon.type = bandPage ? 'image/png' : defaultIconType
})

export default router
