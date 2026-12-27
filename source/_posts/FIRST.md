---
title: MarkDown语法示例
seo_title: Markdown 常用语法与 Hexo 写作示例
description: 通过标题、列表、代码块和图片示例了解 Markdown 排版，并查看 Hexo 新建文章、本地预览和生成静态页面的常用命令。
comments: true
categories: Markdown
aubot: DocX
aubot_link: 'https://github.com/DooocX'
tags:
  - Markdown
excerpt: 整理了常见的MarkDown语法
toc: true
date: 2025-1-24 11:23:36
cover: 'https://cdn.jsdelivr.net/gh/DooocX/DocX_Images@main/DeathStranding.jpg'
---

# 标题一

## 标题二

### 标题三

#### 标题四

##### 标题五

**这是加粗**

*这是斜体*

~~这是横线~~

* 无序列表
  >开始学习
* 无序列表

1. 有序列表1
2. 有序列表2

`内嵌代码`

```
代码块
```

>引用
>1
>>1
>>>1


现在来演示一下换行
* * *
我们有分隔线了
<u>现在展示下划线</u>
现在没了 [^F]。


这是一个链接 [菜鸟教程](https://www.runoob.com)
<https://www.runoob.com>

![RUNOOB 图标](https://static.jyshare.com/images/runoob-logo.png)

![RUNOOB 图标](https://static.jyshare.com/images/runoob-logo.png "RUNOOB")

<img src="https://static.jyshare.com/images/runoob-logo.png" width="50%" alt="菜鸟教程 RUNOOB 标志">


|  表头   | 表头  |
|  ----  | ----  |
| 单元格  | 单元格 |
| 单元格  | 单元格 |

使用 <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Del</kbd> 重启电脑

[^F]: 菜鸟教程 -- 学的不仅是技术，更是梦想！！！

## Quick Start

### Create a new post

``` bash
$ hexo new "My New Post"
```

More info: [Writing](https://hexo.io/docs/writing.html)

### Run server

``` bash
$ hexo server
```

More info: [Server](https://hexo.io/docs/server.html)

### Generate static files

``` bash
$ hexo generate
```

More info: [Generating](https://hexo.io/docs/generating.html)

### Deploy to remote sites

``` bash
$ hexo deploy
```

More info: [Deployment](https://hexo.io/docs/one-command-deployment.html)

### Markdown 图片语法示例

```markdown
![GitHub Logo](/images/logo.png)
![Alt Text](url)
```

