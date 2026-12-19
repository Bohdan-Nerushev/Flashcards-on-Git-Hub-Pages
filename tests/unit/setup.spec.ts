import { describe, expect, it } from 'vitest';
import { defineStore } from 'pinia';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';

const useCounterStore = defineStore('setup-sanity-counter', {
  state: () => ({ count: 0 }),
  actions: {
    increment() {
      this.count += 1;
    },
  },
});

describe('test environment setup', () => {
  it('provides jsdom globals and isolated localStorage', () => {
    expect(typeof window).toBe('object');
    expect(typeof document).toBe('object');
    expect(localStorage.getItem('sanity-key')).toBeNull();

    localStorage.setItem('sanity-key', '1');
    expect(localStorage.getItem('sanity-key')).toBe('1');
  });

  it('clears localStorage between tests', () => {
    expect(localStorage.getItem('sanity-key')).toBeNull();
  });

  it('resets Pinia state between tests and mounts Vue components', () => {
    const store = useCounterStore();
    expect(store.count).toBe(0);
    store.increment();
    expect(store.count).toBe(1);

    const Hello = defineComponent({
      template: '<p>Hello Test</p>',
    });
    const wrapper = mount(Hello);
    expect(wrapper.text()).toBe('Hello Test');
  });
});
