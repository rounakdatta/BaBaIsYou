import { createRouter, createWebHashHistory } from 'vue-router'
import levels from '@/assets/levels'

// Distinct history entries let Android Back return to the level list.
// Only known level numbers can select a file to load.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'Home', component: () => import('@/pages/HomePage.vue') },
    { path: '/levels', name: 'Level', component: () => import('@/pages/LevelList.vue') },
    {
      path: '/play/:id(\\d+)',
      name: 'Game',
      component: () => import('@/pages/GameLayout.vue'),
      props: route => ({ level: levels[Number(route.params.id) - 1] })
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

router.beforeEach(to => {
  if (to.name === 'Game' && !levels[Number(to.params.id) - 1]) return { name: 'Level' }
})
