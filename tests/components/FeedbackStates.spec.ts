import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import LoadingState from '@/components/feedback/LoadingState.vue';
import EmptyState from '@/components/feedback/EmptyState.vue';
import ErrorState from '@/components/feedback/ErrorState.vue';
import { MESSAGES } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

describe('LoadingState', () => {
  it('renders accessible status semantics with role="status" and aria-busy="true"', () => {
    const wrapper = mount(LoadingState);
    const statusEl = wrapper.find('[role="status"]');

    expect(statusEl.exists()).toBe(true);
    expect(statusEl.attributes('aria-busy')).toBe('true');
    expect(wrapper.text()).toContain(MESSAGES.uk['state.loading']);
  });

  it('supports custom message override and reacts to UI language', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const defaultWrapper = mount(LoadingState);
    expect(defaultWrapper.text()).toContain(MESSAGES.en['state.loading']);

    const customWrapper = mount(LoadingState, {
      props: { message: 'Fetching deck…' },
    });
    expect(customWrapper.text()).toContain('Fetching deck…');
  });
});

describe('EmptyState', () => {
  it('renders default localized empty message without action button when not provided', () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(EmptyState);

    expect(wrapper.text()).toContain(MESSAGES.en['state.empty']);
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('renders custom message and optional action button that emits action on click', async () => {
    const wrapper = mount(EmptyState, {
      props: {
        title: 'No cards',
        message: 'This topic has no words yet.',
        actionLabel: 'Back to Topics',
      },
    });

    expect(wrapper.text()).toContain('No cards');
    expect(wrapper.text()).toContain('This topic has no words yet.');

    const actionBtn = wrapper.find('button');
    expect(actionBtn.exists()).toBe(true);
    expect(actionBtn.text()).toBe('Back to Topics');

    await actionBtn.trigger('click');
    expect(wrapper.emitted('action')).toHaveLength(1);
  });
});

describe('ErrorState', () => {
  it('renders role="alert", descriptive error copy, and emits retry when Retry is clicked', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(ErrorState, {
      props: {
        message: 'Unable to load topics manifest.',
      },
    });

    const alertEl = wrapper.find('[role="alert"]');
    expect(alertEl.exists()).toBe(true);
    expect(alertEl.text()).toContain(MESSAGES.en['state.errorTitle']);
    expect(alertEl.text()).toContain('Unable to load topics manifest.');

    const buttons = wrapper.findAll('button');
    expect(buttons).toHaveLength(1);
    const retryBtn = buttons[0]!;
    expect(retryBtn.text()).toBe(MESSAGES.en['state.retry']);

    await retryBtn.trigger('click');
    expect(wrapper.emitted('retry')).toHaveLength(1);
  });

  it('renders optional Back to Topics action and emits back when clicked', async () => {
    const settings = useSettingsStore();
    settings.setUiLang('en');

    const wrapper = mount(ErrorState, {
      props: {
        title: 'Topic not found',
        message: 'The requested deck could not be loaded.',
        showBack: true,
      },
    });

    expect(wrapper.text()).toContain('Topic not found');
    expect(wrapper.text()).toContain('The requested deck could not be loaded.');

    const buttons = wrapper.findAll('button');
    expect(buttons).toHaveLength(2);
    const retryBtn = buttons[0]!;
    const backBtn = buttons[1]!;
    expect(retryBtn.text()).toBe(MESSAGES.en['state.retry']);
    expect(backBtn.text()).toBe(MESSAGES.en['study.back']);

    await backBtn.trigger('click');
    expect(wrapper.emitted('back')).toHaveLength(1);
  });
});
