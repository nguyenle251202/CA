(() => {
    'use strict';

    if (location.origin !== 'https://freelunch.quandaso.xyz'
        || !/^\/xadmin(?:\/|$)/.test(location.pathname)
        || document.getElementById('autoca-widget')) return;

    const weekday = new Intl.DateTimeFormat('en-US', {
        weekday: 'short', timeZone: 'Asia/Ho_Chi_Minh'
    });
    const isFriday = () => weekday.format(new Date()) === 'Fri';

    function element(tag, text = '', attributes = {}) {
        const node = document.createElement(tag);
        node.textContent = text;
        for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
        return node;
    }

    const widget = document.createElement('div');
    widget.id = 'autoca-widget';
    const shadow = widget.attachShadow({ mode: 'closed' });
    const style = new CSSStyleSheet();
    style.replaceSync(`
        :host {
            all: initial;
            position: fixed;
            right: 16px;
            bottom: 16px;
            z-index: 10000;
            width: max-content;
            color-scheme: light;
            font: 14px/1.4 system-ui, sans-serif;
        }
        [hidden] { display: none !important; }
        *, *::before, *::after { box-sizing: border-box; }
        form, #bubble {
            margin: 0;
            background: #172136;
            color: #fff;
            border: 2px solid #fff;
            box-shadow: 0 4px 14px #0005;
        }
        form {
            display: grid;
            gap: 8px;
            width: min(280px, calc(100vw - 16px));
            max-height: calc(100dvh - 16px);
            overflow: auto;
            overflow-wrap: anywhere;
            border-radius: 10px;
            padding: 12px;
        }
        header { display: flex; align-items: center; gap: 8px; }
        strong { flex: 1; padding: 6px 0; }
        [data-drag-handle] { cursor: grab; touch-action: none; user-select: none; }
        [data-dragging] { cursor: grabbing; }
        button, input { font: inherit; }
        button { min-height: 32px; border-radius: 6px; border: 1px solid #c6cede; cursor: pointer; }
        button:disabled { cursor: default; }
        button:focus-visible, input:focus-visible { outline: 2px solid #72dfee; outline-offset: 2px; }
        #minimize { min-width: 32px; background: transparent; color: inherit; font-size: 20px; line-height: 1; }
        input[type="number"] { width: 5em; margin-inline-start: 4px; }
        input[type="checkbox"] { margin: 0 4px 0 0; }
        button[type="submit"] { background: #b9f5ed; color: #122642; font-weight: 650; }
        button[type="submit"]:disabled { opacity: .65; }
        output { color: #e0e8f6; }
        #bubble { display: grid; place-items: center; width: 52px; height: 52px; padding: 0; border-radius: 50%; font-size: 16px; font-weight: 700; }
    `);
    shadow.adoptedStyleSheets = [style];

    const panel = element('form', '', { id: 'autoca-panel', 'aria-label': 'AutoCA' });
    const header = element('header');
    const dragHandle = element('strong', 'AutoCA', { 'data-drag-handle': '', title: 'Kéo để di chuyển' });
    const minimize = element('button', '−', {
        type: 'button', id: 'minimize', 'aria-label': 'Thu nhỏ AutoCA', title: 'Thu nhỏ AutoCA'
    });
    header.append(dragHandle, minimize);

    const quantityLabel = element('label', 'Số vé cần mua');
    const quantity = element('input', '', { name: 'quantity', type: 'number', min: '1', step: '1', required: '' });
    quantityLabel.append(quantity);

    const fridayOption = element('label', '', { hidden: '' });
    const fridayTicket = element('input', '', { name: 'fridayTicket', type: 'checkbox', disabled: '' });
    fridayOption.append(fridayTicket, 'Chỉ săn vé 35.000 ₫');

    const start = element('button', 'Bật tự động mua', { type: 'submit' });
    const stop = element('button', 'Dừng', { type: 'button', disabled: '' });
    const status = element('output', 'Chưa bật.', { 'aria-live': 'polite' });
    panel.append(header, quantityLabel, fridayOption, start, stop, status);

    const bubble = element('button', 'CA', {
        type: 'button', id: 'bubble', hidden: '', 'data-drag-handle': '',
        title: 'Bấm để mở AutoCA. Kéo để di chuyển.', 'aria-label': 'Mở AutoCA', 'aria-controls': panel.id
    });
    shadow.append(panel, bubble);
    document.body.append(widget);

    function placeWidget(left, top) {
        const viewport = document.documentElement;
        const maxLeft = Math.max(0, viewport.clientWidth - widget.offsetWidth);
        const maxTop = Math.max(0, viewport.clientHeight - widget.offsetHeight);
        Object.assign(widget.style, {
            left: `${Math.max(0, Math.min(left, maxLeft))}px`,
            top: `${Math.max(0, Math.min(top, maxTop))}px`,
            right: 'auto', bottom: 'auto'
        });
    }

    let drag = null;
    let dragMoved = false;

    function startDrag(event) {
        if (drag || !event.isPrimary || event.button !== 0) return;
        const handle = event.currentTarget;
        const { left, top } = widget.getBoundingClientRect();
        drag = { handle, pointerId: event.pointerId, x: event.clientX, y: event.clientY, left, top };
        dragMoved = false;
        handle.setPointerCapture(event.pointerId);
        handle.setAttribute('data-dragging', '');
    }

    function endDrag(event) {
        if (event.pointerId !== drag?.pointerId) return;
        drag.handle.removeAttribute('data-dragging');
        drag = null;
    }

    dragHandle.addEventListener('pointerdown', startDrag);
    bubble.addEventListener('pointerdown', startDrag);
    window.addEventListener('pointermove', event => {
        if (event.pointerId !== drag?.pointerId) return;
        if (event.buttons === 0) {
            endDrag(event);
            return;
        }
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!dragMoved && Math.hypot(dx, dy) < 5) return;
        dragMoved = true;
        placeWidget(drag.left + dx, drag.top + dy);
    }, true);
    window.addEventListener('pointerup', endDrag, true);
    window.addEventListener('pointercancel', endDrag, true);
    window.addEventListener('lostpointercapture', endDrag, true);

    function setMinimized(minimized) {
        const { right, bottom } = widget.getBoundingClientRect();
        panel.hidden = minimized;
        bubble.hidden = !minimized;
        placeWidget(right - widget.offsetWidth, bottom - widget.offsetHeight);
        (minimized ? bubble : minimize).focus({ preventScroll: true });
    }

    minimize.addEventListener('click', () => setMinimized(true));
    bubble.addEventListener('click', event => {
        if (event.detail === 0 || !dragMoved) setMinimized(false);
    });
    window.addEventListener('resize', () => {
        const { left, top } = widget.getBoundingClientRect();
        placeWidget(left, top);
    });

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (sender.id !== chrome.runtime.id || !widget.isConnected) return;
        if (message?.type === 'autoca:ready') sendResponse(true);
        if (message?.type === 'autoca:show') {
            if (panel.hidden) setMinimized(false);
            (quantity.disabled ? minimize : quantity).focus({ preventScroll: true });
            sendResponse(true);
        }
    });

    let running = false;
    let stopping = false;

    function refreshFridayOption() {
        const friday = isFriday();
        fridayOption.hidden = !friday;
        fridayTicket.disabled = running || !friday;
        if (!friday) fridayTicket.checked = false;
    }

    refreshFridayOption();
    window.setInterval(refreshFridayOption, 1000);

    function isFridayPrice(price) {
        return price === 35000 || (typeof price === 'string'
            && /^35(?:000(?:[.,]0{1,2})?|[.,\s]000)(?:\s*(?:đ|₫|VNĐ|VND))?$/i.test(price.trim()));
    }

    async function readJson(response, action) {
        if (response.redirected || [401, 403, 419].includes(response.status)) {
            throw new Error(`${action}: phiên đăng nhập hoặc CSRF bị từ chối. Kiểm tra trang trước khi bật lại.`);
        }
        if (!response.ok) throw new Error(`${action}: HTTP ${response.status}.`);
        if (!response.headers.get('content-type')?.includes('application/json')) {
            throw new Error(`${action}: trang không trả về JSON.`);
        }
        return response.json();
    }

    function csrfHeaders() {
        const token = document.querySelector('meta[name="csrf-token"]')?.content.trim();
        if (token) return { 'X-CSRF-TOKEN': token };

        const cookie = document.cookie.split(/;\s*/).find(entry => entry.startsWith('XSRF-TOKEN='));
        if (cookie && cookie.length > 'XSRF-TOKEN='.length) {
            return { 'X-XSRF-TOKEN': decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) };
        }
        throw new Error('Trang chưa cấp CSRF cho phiên hiện tại. Tải lại trang trước khi bật.');
    }

    async function buyUntil(target, onlyFridayPrice) {
        let bought = 0;
        const purchasedIds = new Set();
        const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
        const ticketLabel = onlyFridayPrice ? 'vé 35.000 ₫' : 'vé';
        const canBuyToday = () => !onlyFridayPrice || isFriday();

        while (!stopping && bought < target && canBuyToday()) {
            status.textContent = `Đã mua ${bought}/${target}. Đang đợi ${ticketLabel} rao bán…`;
            const response = await fetch(`${location.origin}/xadmin/orders/dataSales`, {
                headers, mode: 'same-origin', cache: 'no-store'
            });
            const listing = await readJson(response, 'Đọc danh sách vé');
            if (listing?.code !== 0 || !Array.isArray(listing?.data?.onSaleItems)) {
                throw new Error('Không đọc được danh sách vé từ trang.');
            }

            for (const ticket of listing.data.onSaleItems) {
                if (stopping || bought === target || !canBuyToday()) break;
                if (onlyFridayPrice && !isFridayPrice(ticket?.price)) continue;
                const id = ticket?.id;
                if (!(typeof id === 'string' && id.trim()) && !Number.isSafeInteger(id)) continue;
                const key = String(id);
                if (purchasedIds.has(key)) continue;

                const verification = csrfHeaders();
                status.textContent = `Đã mua ${bought}/${target}. Đang mua ${ticketLabel} tiếp theo…`;
                try {
                    const result = await fetch(`${location.origin}/xadmin/orders/buySale`, {
                        method: 'POST', mode: 'same-origin',
                        headers: { ...headers, ...verification, 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id })
                    });
                    const receipt = await readJson(result, 'Mua vé');
                    if (receipt?.code !== 0) throw new Error('Trang không xác nhận giao dịch thành công.');
                } catch (error) {
                    throw new Error(`Đã xác nhận ${bought}/${target} vé. ${error.message} Kiểm tra lịch sử mua trước khi bật lại.`);
                }

                purchasedIds.add(key);
                bought += 1;
            }

            if (!stopping && bought < target && canBuyToday()) {
                await new Promise(resolve => setTimeout(resolve, 3000));
            }
        }
        if (bought === target) {
            status.textContent = `Đã mua đủ ${bought} ${ticketLabel}.`;
        } else if (!canBuyToday()) {
            status.textContent = `Đã hết thứ Sáu. Đã mua ${bought}/${target} ${ticketLabel}.`;
        } else {
            status.textContent = `Đã dừng ở ${bought}/${target} ${ticketLabel}.`;
        }
    }

    stop.addEventListener('click', () => {
        stopping = true;
        stop.disabled = true;
        status.textContent = 'Đang dừng…';
    });

    panel.addEventListener('submit', async event => {
        event.preventDefault();
        const target = quantity.valueAsNumber;
        if (!event.isTrusted || running || !Number.isSafeInteger(target) || target < 1) return;
        const onlyFridayPrice = fridayTicket.checked;
        if (onlyFridayPrice && !isFriday()) {
            refreshFridayOption();
            status.textContent = 'Vé 35.000 ₫ chỉ săn được vào thứ Sáu.';
            return;
        }
        if (!navigator.locks) {
            status.textContent = 'Trình duyệt chưa hỗ trợ khóa để tránh mua trùng giữa các tab.';
            return;
        }

        running = true;
        stopping = false;
        start.disabled = true;
        quantity.disabled = true;
        refreshFridayOption();
        stop.disabled = false;
        try {
            await navigator.locks.request('autoca-market-buy', { ifAvailable: true }, async lock => {
                if (!lock) {
                    status.textContent = 'AutoCA đang chạy ở tab khác.';
                    return;
                }
                csrfHeaders();
                await buyUntil(target, onlyFridayPrice);
            });
        } catch (error) {
            status.textContent = `Đã dừng. ${error.message}`;
        } finally {
            running = false;
            start.disabled = false;
            quantity.disabled = false;
            refreshFridayOption();
            stop.disabled = true;
        }
    });
})();
