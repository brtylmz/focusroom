import { MENU, tr, type MenuItemId, type OrderPublic } from '@focusroom/shared';
import { el } from './dom.js';

export interface OrderPanelHooks {
  submit(itemId: MenuItemId): void;
  onCountChange?(count: number): void;
}

const STATUS_TEXT: Record<OrderPublic['state'], string> = {
  preparing: tr.order.preparing,
  delivering: tr.order.delivering,
  served: tr.order.served,
};

/** Order menu view inside the room studio drawer. */
export class OrderPanel {
  readonly element: HTMLElement;
  private readonly buttons = new Map<MenuItemId, HTMLButtonElement>();
  private readonly list: HTMLElement;
  private readonly hint: HTMLElement;
  private orders: OrderPublic[] = [];
  private seated = false;

  constructor(parent: HTMLElement, private readonly hooks: OrderPanelHooks) {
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

    this.element = el('div', { class: 'drawer-view order-view', attrs: { 'aria-label': tr.order.heading } }, [
      grid,
      this.hint,
      this.list,
    ]);
    this.element.hidden = true;
    parent.append(this.element);
    this.setSeated(false);
    this.render();
  }

  setSeated(seated: boolean): void {
    this.seated = seated;
    this.hint.hidden = seated;
    for (const button of this.buttons.values()) button.disabled = !seated;
  }

  setOrders(orders: OrderPublic[]): void {
    this.orders = [...orders];
    this.hooks.onCountChange?.(this.orders.length);
    this.render();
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
