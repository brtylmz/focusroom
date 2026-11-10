import { MENU, tr, type MenuItemId, type OrderPublic } from '@focusroom/shared';
import { el } from './dom.js';

export interface OrderPanelHooks {
  submit(itemId: MenuItemId): void;
  openChanged(open: boolean): void;
}

const STATUS_TEXT: Record<OrderPublic['state'], string> = {
  preparing: tr.order.preparing,
  delivering: tr.order.delivering,
  served: tr.order.served,
};

/** Floating menu panel with one button per menu item and the local player's order list. */
export class OrderPanel {
  readonly element: HTMLElement;
  readonly toggleButton: HTMLButtonElement;
  private readonly buttons = new Map<MenuItemId, HTMLButtonElement>();
  private readonly list: HTMLElement;
  private readonly hint: HTMLElement;
  private orders: OrderPublic[] = [];
  private seated = false;
  private open = false;

  constructor(parent: HTMLElement, private readonly hooks: OrderPanelHooks) {
    this.toggleButton = el('button', {
      class: 'ghost small',
      text: tr.order.open,
      attrs: { 'aria-expanded': 'false' },
      on: { click: () => this.toggle() },
    });

    const grid = el('div', { class: 'order-grid' });
    for (const item of MENU) {
      const button = el('button', {
        class: 'order-item',
        text: item.name,
        attrs: { type: 'button' },
        on: { click: () => this.hooks.submit(item.id) },
      });
      this.buttons.set(item.id, button);
      grid.append(button);
    }

    this.hint = el('p', { class: 'hint', text: tr.order.hint });
    this.list = el('div', { class: 'order-list', attrs: { role: 'list' } });

    this.element = el('div', { class: 'panel order-panel', attrs: { 'aria-label': tr.order.heading } }, [
      el('div', { class: 'collapsible-head' }, [
        el('h2', { text: tr.order.heading }),
        el('button', { class: 'ghost small', text: tr.app.close, on: { click: () => this.setOpen(false) } }),
      ]),
      grid,
      this.hint,
      this.list,
    ]);
    this.element.hidden = true;
    parent.append(this.element);
    this.render();
  }

  setSeated(seated: boolean): void {
    if (seated === this.seated) return;
    this.seated = seated;
    this.hint.hidden = seated;
    for (const button of this.buttons.values()) button.disabled = !seated;
    this.render();
  }

  setOrders(orders: OrderPublic[]): void {
    this.orders = [...orders];
    this.render();
  }

  setOpen(open: boolean): void {
    if (open === this.open) return;
    this.open = open;
    this.element.hidden = !open;
    this.toggleButton.setAttribute('aria-expanded', String(open));
    this.hooks.openChanged(open);
  }

  toggle(): void {
    this.setOpen(!this.open);
  }

  isOpen(): boolean {
    return this.open;
  }

  dispose(): void {
    this.element.remove();
  }

  private render(): void {
    this.list.replaceChildren();
    for (const order of this.orders) {
      const name = MENU.find((item) => item.id === order.itemId)?.name ?? order.itemId;
      this.list.append(
        el('div', { class: 'order-row', attrs: { role: 'listitem' } }, [
          el('span', { text: name }),
          el('span', { class: 'order-status', text: STATUS_TEXT[order.state] }),
        ]),
      );
    }
  }
}
