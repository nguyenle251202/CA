'use strict';

const ticketPage = 'https://freelunch.quandaso.xyz/xadmin';
const action = document.getElementById('action');
const message = document.getElementById('message');
let ticketTabId;

async function checkActiveTab() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id !== undefined
            && await chrome.tabs.sendMessage(tab.id, { type: 'autoca:ready' }, { frameId: 0 })) {
            ticketTabId = tab.id;
        }
    } catch {
        // Another page, or a page that was open before the extension was loaded.
    }

    if (ticketTabId === undefined) {
        message.textContent = 'Mở trang vé để dùng bảng AutoCA.';
    } else {
        message.textContent = 'Bảng AutoCA đã sẵn sàng trên tab này.';
        action.textContent = 'Hiện bảng AutoCA';
    }
    action.disabled = false;
}

action.addEventListener('click', async () => {
    action.disabled = true;
    try {
        if (ticketTabId === undefined) {
            await chrome.tabs.create({ url: ticketPage });
        } else if (!await chrome.tabs.sendMessage(ticketTabId, { type: 'autoca:show' }, { frameId: 0 })) {
            throw new Error('AutoCA panel is unavailable');
        }
        window.close();
    } catch {
        message.textContent = ticketTabId === undefined
            ? 'Chưa mở được trang vé. Hãy thử lại.'
            : 'Hãy tải lại tab trang vé rồi mở lại AutoCA.';
        action.disabled = false;
    }
});

void checkActiveTab();
