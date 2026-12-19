import { createRouter, createWebHashHistory, type RouteRecordRaw, type Router } from 'vue-router';
import TopicsView from '@/views/TopicsView.vue';
import StudyView from '@/views/StudyView.vue';

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'topics',
    component: TopicsView,
  },
  {
    path: '/topics/:topicId',
    name: 'study',
    component: StudyView,
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
];

/**
 * Creates a Vue Router instance configured with hash history for static hosting.
 */
export function createAppRouter(): Router {
  return createRouter({
    history: createWebHashHistory(),
    routes,
  });
}

const router = createAppRouter();

export default router;
