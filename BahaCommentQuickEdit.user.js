// ==UserScript==
// @name         巴哈姆特 留言按上鍵快速編輯
// @description  在巴哈姆特哈啦區留言框空白時按方向鍵上（↑），直接編輯自己上一則留言，像 Discord 一樣；編輯完成或按 Esc 取消後自動將焦點切回留言框。
// @namespace    nathan60107
// @version      1.0
// @author       nathan60107(貝果)
// @homepage     https://home.gamer.com.tw/creationCategory.php?owner=nathan60107&c=425332
// @match        https://forum.gamer.com.tw/C.php*
// @match        https://forum.gamer.com.tw/Co.php*
// @icon         https://i2.bahamut.com.tw/apple-touch-icon-144x144.png
// @grant        none
// @run-at       document-idle
// @noframes
// @license      MIT
// @supportURL   https://github.com/nathan60107/BahaCommentQuickEdit/issues
// ==/UserScript==

/**
 * 巴哈姆特哈啦區的留言編輯功能（forum_c.js）是透過點擊每則留言的「…」按鈕
 * （button.tippy-reply-menu），在 Tippy 選單開啟時動態綁定「編輯留言」的點擊事件，
 * 點下去後呼叫閉包內的編輯函式將留言轉成 textarea.content-edit[data-snc]。
 *
 * 本腳本在樓層底部的新增留言框為空白時攔截方向鍵上（ArrowUp）：
 *   1. 在同樓層已顯示的留言中，依 data-comment 的 editable 與 sn 找出自己最新一則可編輯留言
 *      （不受「從舊到新 / 從新到舊」排序影響）。
 *   2. 若頁面上已有其他留言正在編輯，先呼叫 Forum.C.editCommentCancel 取消，
 *      避免巴哈原生的還原快取變數被互相覆蓋。
 *   3. 透過目標留言的 Tippy 選單觸發原生「編輯留言」流程，並將游標移到文字尾端。
 *   4. 編輯送出（Enter）或取消（Esc / 點取消）後，若焦點掉回 body，自動切回原本的新增留言框。
 */

(() => {
  'use strict'

  /** @type { (() => void) | null } */
  let activeCleanup = null

  /**
   * 讀取 .c-reply__item 上的 data-comment JSON 資料。
   * @param { Element } item
   * @returns { { bsn?: number, snB?: number, sn?: number, editable?: boolean, content?: string } | null }
   */
  function getCommentData(item) {
    const raw = item.getAttribute('data-comment')
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }

  /**
   * 判斷是否為樓層底部的「新增留言」輸入框（排除正在編輯中的留言輸入框）。
   * @param { EventTarget | null } el
   * @returns { el is HTMLTextAreaElement }
   */
  function isNewCommentInput(el) {
    return (
      el instanceof HTMLTextAreaElement &&
      el.classList.contains('content-edit') &&
      !el.hasAttribute('data-snc') &&
      !el.closest('.c-reply__item')
    )
  }

  /**
   * 找出該樓層目前已顯示的留言中，自己最新一則可編輯的留言元素。
   * 以 data-comment.sn 最大值為準，不論留言排序是從舊到新或從新到舊皆適用。
   * @param { HTMLTextAreaElement } textarea
   * @returns { HTMLElement | null }
   */
  function findLastEditableComment(textarea) {
    const snB = textarea.dataset.snb
    const list =
      (snB && document.getElementById(`Commendlist_${snB}`)) ||
      textarea.closest('.c-reply')?.querySelector('[id^="Commendlist_"]')
    if (!list) return null

    /** @type { HTMLElement | null } */
    let latestItem = null
    let latestSn = -Infinity

    for (const item of list.querySelectorAll('.c-reply__item')) {
      if (!(item instanceof HTMLElement)) continue
      const data = getCommentData(item)
      if (!data?.editable) continue

      const sn = Number(data.sn)
      if (Number.isFinite(sn)) {
        if (sn >= latestSn) {
          latestSn = sn
          latestItem = item
        }
      } else if (latestSn === -Infinity) {
        latestItem = item
      }
    }

    return latestItem
  }

  /**
   * 取消頁面上其他正在編輯中的留言。
   * 巴哈原生的 forum_c.js 共用單一變數儲存編輯前的 HTML，同時開啟多則編輯會互相覆蓋。
   * @param { HTMLElement } exceptItem
   */
  function cancelOtherEditing(exceptItem) {
    const activeEdit = document.querySelector('.c-reply__item textarea.content-edit[data-snc]')
    if (!activeEdit || exceptItem.contains(activeEdit)) return
    window.Forum?.C?.editCommentCancel?.(activeEdit)
  }

  /**
   * 透過原生 Tippy 選單觸發指定留言進入編輯模式，並回傳編輯用 textarea。
   * @param { HTMLElement } item
   * @returns { HTMLTextAreaElement | null }
   */
  function openCommentEdit(item) {
    const existing = item.querySelector('textarea.content-edit[data-snc]')
    if (existing instanceof HTMLTextAreaElement) return existing

    const menuBtn = item.querySelector('.tippy-reply-menu')
    if (!(menuBtn instanceof HTMLElement)) return null

    if (!menuBtn._tippy) {
      window.Forum?.C?.bindReplyMenuTippy?.(item)
    }
    const tip = menuBtn._tippy
    if (!tip) return null

    tip.show()
    const editLink = tip.popper?.querySelector('.dropdown-menu li:first-child a')
    if (!(editLink instanceof HTMLElement) || editLink.parentElement?.style.display === 'none') {
      tip.hide()
      return null
    }

    editLink.click()
    const editTextarea = item.querySelector('textarea.content-edit[data-snc]')
    return editTextarea instanceof HTMLTextAreaElement ? editTextarea : null
  }

  /**
   * 聚焦編輯框並將游標移至文字尾端。
   * @param { HTMLTextAreaElement } textarea
   */
  function focusAtEnd(textarea) {
    textarea.focus()
    const len = textarea.value.length
    textarea.setSelectionRange(len, len)
    textarea.scrollIntoView({ block: 'nearest' })
  }

  /**
   * 監聽編輯框結束（按 Esc 取消或按 Enter 送出後被替換），
   * 若焦點掉回 body 則自動切回原本的新增留言框。
   * @param { HTMLTextAreaElement } editTextarea
   * @param { HTMLTextAreaElement } sourceTextarea
   * @param { Node } listContainer
   */
  function watchEditFinish(editTextarea, sourceTextarea, listContainer) {
    activeCleanup?.()

    const observer = new MutationObserver(() => {
      if (editTextarea.isConnected) return
      cleanup()
      queueMicrotask(() => {
        if (!sourceTextarea.isConnected) return
        const active = document.activeElement
        if (!active || active === document.body || !active.isConnected) {
          sourceTextarea.focus({ preventScroll: true })
        }
      })
    })

    function cleanup() {
      observer.disconnect()
      if (activeCleanup === cleanup) activeCleanup = null
    }

    observer.observe(listContainer, { childList: true, subtree: true })
    activeCleanup = cleanup
  }

  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.key !== 'ArrowUp' ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.isComposing ||
        e.keyCode === 229
      ) {
        return
      }

      const target = e.target
      if (!isNewCommentInput(target)) return
      if (target.value.length > 0) return
      // 避免干擾巴哈內建的 @ 標記選單
      if (target._tippy?.state?.isVisible) return

      const item = findLastEditableComment(target)
      if (!item) return

      e.preventDefault()
      e.stopPropagation()

      activeCleanup?.()
      cancelOtherEditing(item)

      const editTextarea = openCommentEdit(item)
      if (!editTextarea) return

      focusAtEnd(editTextarea)

      const listContainer = item.parentElement
      if (listContainer) {
        watchEditFinish(editTextarea, target, listContainer)
      }
    },
    true
  )
})()
