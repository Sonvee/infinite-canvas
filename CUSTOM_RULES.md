# 定制分支规则

## Web 端定制范围与文档限制（强制执行）

- `custom` 分支仅做 Web 端定制。代码改动必须限于当前定制所需的范围，以减少将 `main` 合并到 `custom` 时的冲突。
- **禁止私自修改文档。** 只有用户在当前任务中明确要求时，才可在授权范围内新增、修改或删除文档。此规则适用于 `CHANGELOG.md`、README、待办和待测试记录等文档，优先于项目的通用文档维护要求。

## 分支更新同步

- `main` 仅用于通过 GitHub 的 Fork Sync 同步官方上游代码。禁止在本地或远端 `main` 上进行任何定制修改，也禁止将 `custom` 合并回 `main`。定制代码和规则文件都只维护在 `custom`。
- 用户在 GitHub 上对 `main` 完成 Fork Sync 后，AI 应协助将更新合并到 `custom`。先用 `git fetch origin` 获取同步后的 `origin/main`，确认工作区中的现有改动已妥善保留，再在 `custom` 分支执行 `git merge --no-ff --no-commit origin/main`。
- 同步必须使用 Merge 并保留合并提交，不使用 Rebase、Squash 或 Cherry-pick 替代。遇到冲突时仅在 `custom` 上处理，兼顾官方更新与定制行为；无法确定取舍时，请用户确认。合并结果由用户审查后提交和推送。

### Git 操作示例

在 GitHub 上完成 `main` 的 Fork Sync 后，在本地仓库根目录按步骤执行。

1. 检查工作区。如果有未提交改动或正在进行的合并，先处理完再继续。

   ```sh
   git status
   ```

2. 获取远端更新，切换到 `custom`，查看尚未合入的官方提交。如果 `git log` 没有输出，本次无需合并。

   ```sh
   git fetch origin
   git switch custom
   git log --oneline HEAD..origin/main
   ```

3. 确认当前分支是 `custom` 后开始合并。`--no-ff` 确保有更新时使用合并提交，`--no-commit` 留出审查合并结果的机会。

   ```sh
   git branch --show-current
   git merge --no-ff --no-commit origin/main
   ```

   如有冲突，先列出冲突文件，逐个编辑解决后再暂存。将示例路径替换为实际文件路径。

   ```sh
   git diff --name-only --diff-filter=U
   git add -- "path/to/resolved-file"
   ```

4. 确认没有未解决的冲突，检查暂存区中的合并结果。如需在提交前取消本次合并，执行 `git merge --abort`。

   ```sh
   git status
   git diff --cached --check
   git diff --cached
   ```

5. 审查通过后，由用户提交合并并推送到远端 `custom`。

   ```sh
   git commit
   git push origin custom:custom
   ```

## 工具调用失败止损（强制）

- 工具调用已明确失败时，不得用相同参数或等价方式重复调用，除非出现新的有效证据表明重试可能成功。
- 文件或图片路径读取失败后，必须先确认真实可访问路径，再继续读取；不得猜测路径并循环重试。
- 缺少可靠输入依据时，不得连续修改同一处代码或参数进行盲试；应停止修改并先取得可验证依据。
- 同一问题连续出现工具失败或修改结果互相覆盖时，立即停止当前循环，检查失败原因后再继续。
- 主方案暂不可用时，先向用户说明并排查恢复；任何替代方案（如浏览器不可用时改用页面抓取或截图）都须先取得用户明确同意。

## 网络代理故障止损

- 联网失败时先检查 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 的进程、用户和系统值，发现无效地址（如 `127.0.0.1:9`）后再清理，不得盲目重复请求。
- 清空当前进程代理后用 `curl --noproxy "*"` 验证一次，并记录结果。子进程清理不会修改父进程或工具注入的环境；若错误值每次重现，应停止重试并说明环境注入范围。
- 根据结果区分代理、DNS、TCP、TLS 或 HTTP/3 故障；同一失败请求不得换工具反复撞试。

## 文件编码

- 项目文本文件统一使用 UTF-8 无 BOM 编码。编辑现有文本文件时，必须确保保存结果仍为 UTF-8 无 BOM，不得写入 BOM、乱码或发生意外编码转换。

## apply_patch 使用规范

- 使用 `apply_patch` 时，补丁控制标记（如 `*** Begin Patch`、`*** End Patch`）必须独占一行，不得添加 `+` 或 `-` 前缀；仅实际新增或删除的文件内容行使用相应前缀。
- 遇到补丁结构错误时，先检查控制标记与内容行前缀，再判断工具或环境问题。

## apply_patch 熔断规则

- 同一处修改 apply_patch 最多尝试 2 次，禁止原样重试。
- 第一次失败后，先用 git diff 和重新读取目标代码段确认修改是否已经落地；已落地就直接收尾，不要再打补丁。
- 第二次仍失败，立即停止并向我汇报原始报错，不要继续重试，不要改走 PowerShell here-string 或 apply_patch.bat 绕路。
- 补丁上下文必须来自刚刚重新读取的文件内容，优先用纯 ASCII 的短上下文，单次只改 1–3 个相邻区块。
