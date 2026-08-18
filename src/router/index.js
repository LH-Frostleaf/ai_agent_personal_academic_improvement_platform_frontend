import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login', // 浏览器地址栏访问路径
    name: 'Login',  // 路由名称
    component: () => import('@/views/Login.vue'), // 路由组件
    meta: { requiresAuth: false },  // 标记此页面不需要登录即可访问
  },
  {
    path: '/',
    component: () => import('@/views/Layout.vue'),
    redirect: '/dashboard',   // 访问根路径 / 时，自动重定向到 /dashboard
    meta: { requiresAuth: true },
    children: [   // 子路由
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '首页' },
      },
      {
        path: 'mistakes',
        name: 'Mistakes',
        component: () => import('@/views/Mistakes.vue'),
        meta: { title: '错题本' },
      },
      {
        path: 'study-profile',
        name: 'StudyProfile',
        component: () => import('@/views/StudyProfile.vue'),
        meta: { title: '学习档案' },
      },
      {
        path: 'resources',
        name: 'Resources',
        component: () => import('@/views/Resources.vue'),
        meta: { title: '资源推荐' },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/Profile.vue'),
        meta: { title: '个人信息' },
      },
      {
        path: 'diagnosis',
        name: 'Diagnosis',
        component: () => import('@/views/Diagnosis.vue'),
        meta: { title: '诊断报告' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  const requiresAuth = to.meta.requiresAuth !== false // 默认需要登录，除非明确标记为不需要登录

  if (requiresAuth && !userStore.isLoggedIn()) {
    next('/login')
  } else if (to.path === '/login' && userStore.isLoggedIn()) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router