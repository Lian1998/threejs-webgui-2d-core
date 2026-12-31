# 将项目中目录下或者某个后缀名的文件全部都交给 Git LFS 服务存储
Git LFS 通过仓库中的 `.gitattributes` 配置文件来定义追踪规则, 能够按目录或后缀名匹配文件

利用通配符来匹配特定的文件扩展名, 例如所有的 `.psd` 文件:
```bash
git lfs track "*.psd"
```

> **注意:** 手动写入 `.gitattributes` 足以让 Git LFS 对未来新增的文件生效, 但 `git lfs track` 还会额外处理已存在文件的转换, 并做一些防错检查;  
> `git lfs track` 实际上做了两件事: 1. 写入 `.gitattributes` 2. 调整时间戳(stat-dirty), 让git重新索引已经存在且匹配规则的文件, 将他们转换成LFS指针


# 提交存储并推送仓库
```bash
git add .
git commit -m "chore: 大文件推送"
git lfs push origin --all # 先把LFS对象上传到远程LFS存储
git push # 在推送Git提交(指针文件)
```

- `git add` 时, 匹配到LFS规则的文件不会被塞入Git对象库, 而是生成一个指针文件; 其真实内容暂存在本地 `.git/lfs/objects/`
- `git lfs push origin --all` 是显示的把本地所有的LFS对象上传到远端; (这一步其实是可选的, 正常 git push 时 Git LFS 的 pre-push 钩子会自动上传所需对象; 单独执行它可以先确认大文件上传成功, 再推提交, 避免出现 "提交推上去了但 LFS 对象没传完" 的半成品状态, 也便于排查上传失败)


# 克隆跳过和补下载
通过 `GIT_LFS_SKIP_SMUDGE=1 git clone <repo>` 可以在克隆时只拿到指针文件;  
`SMUDGE` 是克隆/检出时把指针文件替换成真实大文件内容的过滤过程, 设置这个环境变量后：
- 克隆时不下载任何 LFS 大文件, 只拿到指针文件
- 仓库体积小(克隆快), 适合 CI 环境、只改代码不看大文件的场景, 或网络受限时先拿代码
- 之后需要真实文件时, 再手动 git lfs pull 补下载

`git lfs pull` 把当前检出中所有指针文件对应的真实内容下载并替换到工作区;    