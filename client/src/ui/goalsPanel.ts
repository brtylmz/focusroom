import { LIMITS, sanitizeGoalText, tr } from '@focusroom/shared';
import { loadGoals, saveGoals, type GoalItem } from '../app/storage.js';
import { el } from './dom.js';
import { icon } from './icons.js';

export interface GoalsPanelHooks {
  onActiveGoalChange(goal: string | null): void;
  onComplete?(text: string): void;
  onError?(text: string): void;
}

function nextGoalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Study goals view inside the room studio drawer: add/complete/remove goals and pick the active goal. */
export class GoalsPanel {
  readonly element: HTMLElement;
  private readonly countBadge: HTMLElement;
  private readonly activeBanner: HTMLElement;
  private readonly activeText: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly addButton: HTMLButtonElement;
  private readonly list: HTMLElement;
  private goals: GoalItem[] = loadGoals();

  constructor(parent: HTMLElement, private readonly hooks: GoalsPanelHooks) {
    this.countBadge = el('span', { class: 'goal-count' });
    this.activeText = el('span', { class: 'goal-active-text' });
    this.activeBanner = el('div', { class: 'goal-active-banner' }, [
      el('div', { class: 'goal-active-info' }, [
        el('span', { class: 'goal-active-label', text: tr.goals.activeLabel }),
        this.activeText,
      ]),
      el('button', {
        class: 'ghost small',
        text: tr.goals.clearActive,
        attrs: { type: 'button' },
        on: { click: () => this.clearActive() },
      }),
    ]);

    this.input = el('input', {
      attrs: {
        type: 'text',
        maxlength: String(LIMITS.goalMaxLength),
        placeholder: tr.goals.placeholder,
        'aria-label': tr.goals.placeholder,
      },
      on: {
        input: () => this.syncSubmitState(),
        keydown: (e) => {
          if (e.key === 'Escape') this.input.blur();
        },
      },
    });
    this.addButton = el('button', {
      class: 'primary small',
      text: tr.goals.add,
      attrs: { type: 'submit' },
    });

    const form = el(
      'form',
      {
        class: 'goal-form',
        on: {
          submit: (e) => {
            e.preventDefault();
            this.submitGoal();
          },
        },
      },
      [this.input, this.addButton],
    );

    this.list = el('div', { class: 'goal-list', attrs: { role: 'list' } });

    const metaRow = el('div', { class: 'goal-meta-row' }, [
      el('span', { class: 'hint', text: tr.goals.setActive }),
      this.countBadge,
    ]);

    this.element = el('div', { class: 'drawer-view goals-view', attrs: { 'aria-label': tr.goals.heading } }, [
      this.activeBanner,
      form,
      metaRow,
      this.list,
    ]);
    this.element.hidden = true;
    parent.append(this.element);
    this.syncSubmitState();
    this.render();
  }

  activeGoal(): string | null {
    return this.goals.find((g) => g.active && !g.done)?.text ?? null;
  }

  isTyping(): boolean {
    return document.activeElement === this.input;
  }

  focusInput(): void {
    this.input.focus();
  }

  dispose(): void {
    this.element.remove();
  }

  private submitGoal(): void {
    if (this.goals.length >= LIMITS.maxGoals) {
      this.hooks.onError?.(tr.goals.limit);
      return;
    }
    const sanitized = sanitizeGoalText(this.input.value);
    if (!sanitized.ok) return;

    const prevActive = this.activeGoal();
    const shouldActivate = prevActive === null;
    this.goals.unshift({
      id: nextGoalId(),
      text: sanitized.value,
      done: false,
      active: shouldActivate,
      createdAt: Date.now(),
    });
    this.input.value = '';
    this.syncSubmitState();
    this.persistAndRender(prevActive);
  }

  private toggleDone(id: string): void {
    const target = this.goals.find((g) => g.id === id);
    if (!target) return;
    const prevActive = this.activeGoal();
    target.done = !target.done;
    if (target.done) target.active = false;
    this.persistAndRender(prevActive);
    if (target.done) this.hooks.onComplete?.(target.text);
  }

  private toggleActive(id: string): void {
    const target = this.goals.find((g) => g.id === id);
    if (!target || target.done) return;
    const prevActive = this.activeGoal();
    const nextActive = !target.active;
    for (const item of this.goals) item.active = false;
    target.active = nextActive;
    this.persistAndRender(prevActive);
  }

  private clearActive(): void {
    const prevActive = this.activeGoal();
    for (const item of this.goals) item.active = false;
    this.persistAndRender(prevActive);
  }

  private removeGoal(id: string): void {
    const prevActive = this.activeGoal();
    this.goals = this.goals.filter((g) => g.id !== id);
    this.persistAndRender(prevActive);
  }

  private persistAndRender(prevActive: string | null): void {
    saveGoals(this.goals);
    this.render();
    const nextActive = this.activeGoal();
    if (nextActive !== prevActive) this.hooks.onActiveGoalChange(nextActive);
  }

  private syncSubmitState(): void {
    this.addButton.disabled = this.input.value.trim().length === 0;
  }

  private render(): void {
    const doneCount = this.goals.filter((g) => g.done).length;
    this.countBadge.textContent = `${doneCount}/${this.goals.length}`;
    this.countBadge.hidden = this.goals.length === 0;

    const current = this.activeGoal();
    this.activeBanner.hidden = current === null;
    this.activeText.textContent = current ?? '';

    this.list.replaceChildren();
    if (this.goals.length === 0) {
      this.list.append(el('p', { class: 'hint', text: tr.goals.empty }));
      return;
    }

    for (const item of this.goals) {
      const cls = ['goal-item', item.active ? 'is-active' : '', item.done ? 'is-done' : ''].filter(Boolean).join(' ');
      const checkBtn = el(
        'button',
        {
          class: 'goal-check',
          attrs: { type: 'button', 'aria-pressed': String(item.done), 'aria-label': item.text },
          on: { click: () => this.toggleDone(item.id) },
        },
        item.done ? [icon('check', 13)] : [],
      );
      const focusBtn = el(
        'button',
        {
          class: 'goal-focus-btn',
          attrs: {
            type: 'button',
            title: item.active ? tr.goals.clearActive : tr.goals.setActive,
            'aria-pressed': String(item.active),
            'aria-label': item.active ? tr.goals.clearActive : tr.goals.setActive,
          },
          on: { click: () => this.toggleActive(item.id) },
        },
        [icon('target', 14)],
      );
      focusBtn.disabled = item.done;
      const delBtn = el(
        'button',
        {
          class: 'goal-del-btn',
          attrs: { type: 'button', title: tr.goals.delete, 'aria-label': tr.goals.delete },
          on: { click: () => this.removeGoal(item.id) },
        },
        [icon('trash', 13)],
      );

      this.list.append(
        el('div', { class: cls, attrs: { role: 'listitem' } }, [
          checkBtn,
          el('span', { class: 'goal-text', text: item.text }),
          focusBtn,
          delBtn,
        ]),
      );
    }
  }
}
