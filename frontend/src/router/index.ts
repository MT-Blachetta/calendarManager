import { createRouter, createWebHistory } from 'vue-router'
import DayPage from '@/pages/DayPage.vue'
import { isBackendConfigured } from '@/api/backend'
import { afterSetupTarget } from '@/lib/routes'

/**
 * `meta.titleKey` is the i18n key of the page title (document title is set in App.vue).
 * `meta.standalone` pages are shown without the sidebar and the event dialogs.
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/day' },
    { path: '/day/:date?', name: 'day', component: DayPage, meta: { titleKey: 'nav.day' } },
    {
      path: '/month/:month?',
      name: 'month',
      component: () => import('@/pages/MonthPage.vue'),
      meta: { titleKey: 'nav.month' },
    },
    {
      path: '/events',
      name: 'events',
      component: () => import('@/pages/EventsPage.vue'),
      meta: { titleKey: 'nav.events' },
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('@/pages/CategoriesPage.vue'),
      meta: { titleKey: 'nav.categories' },
    },
    {
      path: '/tags',
      name: 'tags',
      component: () => import('@/pages/TagsPage.vue'),
      meta: { titleKey: 'nav.tags' },
    },
    {
      path: '/views/:id?',
      name: 'views',
      component: () => import('@/pages/ViewsPage.vue'),
      meta: { titleKey: 'nav.views' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/pages/SettingsPage.vue'),
      meta: { titleKey: 'nav.settings' },
    },
    {
      path: '/setup',
      name: 'setup',
      component: () => import('@/pages/SetupPage.vue'),
      meta: { titleKey: 'setup.title', standalone: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/day' },
  ],
})

// Until a backend address is stored, every page leads to the start page that asks for it.
router.beforeEach((to) => {
  const configured = isBackendConfigured()
  if (!configured && to.name !== 'setup') {
    return { name: 'setup', query: to.fullPath === '/day' ? {} : { redirect: to.fullPath } }
  }
  if (configured && to.name === 'setup') return afterSetupTarget(to.query.redirect)
})

export default router
