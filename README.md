# 巴哈姆特 留言按上鍵快速編輯

在巴哈姆特哈啦區（`forum.gamer.com.tw/C.php`、`Co.php`）的留言框為空白時，按方向鍵上（`↑`）即可直接編輯自己上一則留言，操作體驗與 Discord 相同。本專案為 userscript，主要原始碼為本 repo 的 `BahaCommentQuickEdit.user.js`。

## 安裝
1. 安裝使用者腳本管理器，例如 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 前往 Greasy Fork 安裝本腳本：https://greasyfork.org/zh-TW/scripts/613165

從 Greasy Fork 安裝後，腳本管理器會自動更新到最新版本。除非要參與開發，否則不需要從本 repo 手動安裝。

## 功能
- **按 `↑` 快速編輯上一則留言**：在樓層底部的留言框為空白（且非輸入法組字中）時按下方向鍵上（`↑`），會直接開啟該樓層中自己最新一則可編輯留言的編輯框，並將游標移至文字尾端。
- **編輯結束自動切回留言框**：按 `Enter` 送出編輯或按 `Esc` 取消編輯後，會自動將焦點切回該樓層的留言框，方便繼續留言或再次按 `↑` 修改。
- **相容不同留言排序**：依留言編號（`sn`）判斷最新一則留言，不論留言區排序設為「從舊到新」或「從新到舊」都能正確找到最後一則自己的留言。
- **避免多則編輯衝突**：若頁面上已有其他留言處於編輯狀態，會先取消前一次編輯再開新的編輯框，避免巴哈原生編輯還原資料被覆蓋。

## 注意事項
- 只會搜尋該樓層**目前已顯示**的留言；如果自己的上一則留言被收合在「還有 N 則留言」內，請先展開留言再按 `↑`。
- 本腳本僅作用於巴哈姆特哈啦區文章頁（`C.php`、`Co.php`），不包含小屋、GNN、公會等頁面。
- 本腳本依賴巴哈姆特的頁面結構與 `Forum.C` 留言選單實作，網站改版後可能失效。

## 快速開發流程（Chrome + Tampermonkey）
1. 確認腳本原始碼為本 repo 的 `BahaCommentQuickEdit.user.js`（Windows 範例路徑：`C:\path\to\BahaCommentQuickEdit\BahaCommentQuickEdit.user.js`）。
2. 開啟 Chrome，若尚未安裝 Tampermonkey 請先安裝。
3. 允許 Tampermonkey 存取本機檔案：開啟 `chrome://extensions/`，找到 Tampermonkey，點選「詳細資料」，開啟「允許存取檔案網址」。
4. 在 Tampermonkey 新增腳本（控制台 → 新增腳本），貼上下方的 header，並將 `@require` 的本機路徑改為你自己的絕對路徑。
5. 儲存腳本。由於 `@require` 指向 `file:///` 網址，每次載入目標頁面時 Tampermonkey 都會從磁碟讀取 `BahaCommentQuickEdit.user.js`，因此在外部修改檔案後重新整理巴哈姆特文章頁即可看到變更。

### Userscript header（貼到 Tampermonkey，並將 `file:///...` 改為你自己的絕對路徑）

```js
// ==UserScript==
// @name         巴哈姆特 留言按上鍵快速編輯
// @description  在巴哈姆特哈啦區留言框空白時按方向鍵上（↑），直接編輯自己上一則留言，像 Discord 一樣；編輯完成或按 Esc 取消後自動將焦點切回留言框。
// @namespace    nathan60107
// @version      0.0.0
// @author       nathan60107(貝果)
// @homepage     https://home.gamer.com.tw/creationCategory.php?owner=nathan60107&c=425332
// @match        https://forum.gamer.com.tw/C.php*
// @match        https://forum.gamer.com.tw/Co.php*
// @icon         https://i2.bahamut.com.tw/apple-touch-icon-144x144.png
// @grant        none
// @run-at       document-idle
// @noframes
// @require      file:///C:/path/to/BahaCommentQuickEdit/BahaCommentQuickEdit.user.js
// ==/UserScript==
```

## 授權
MIT License，見 [LICENSE.txt](LICENSE.txt)。
