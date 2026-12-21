---
title: My retired Raspberry Pi 4 Kubernetes cluster
summary: Notes from my old K3s setup. I’ve since moved my homelab to Proxmox, Ceph and Talos.
hiddenInHomeList: "true"
date: 2022-04-10 09:00:00
lastmod: 2026-12-19
tags:
    - raspberrypi
    - k3s
    - kubernetes
categories:
- automation
keywords:
    - kubernetes
    - cluster
    - raspberrypi
cover:
    image: "posts/images/pi-cluster/cover.jpeg" # image path/url
    alt: "My Raspberry Pi 4 cluster" # alt text
    relative: false # when using page bundles set this to true
    hidden: false # only hide on current single page
---

**Update, December 2026.** I’ve retired this cluster. Here’s [what I run now on Proxmox, Ceph and Talos]({{< relref "/posts/2026-12-19-proxmox-homelab" >}}).

## Prepare the Raspberry Pis

I used [Raspberry Pi Imager](https://www.raspberrypi.com/software/) to write an SD card for each node. Give each Pi its own hostname and enable SSH before writing the card. That way you can reach each node by name without plugging in a keyboard or monitor.

![Selecting the operating system in Raspberry Pi Imager](/posts/images/pi-cluster/pi-imager-os.png)
![Configuring the hostname and SSH in Raspberry Pi Imager](/posts/images/pi-cluster/pi-imager-settings.png)

## Install K3s

Once the Pis were reachable over SSH, I used Techno Tim’s [k3s-ansible](https://github.com/timothystewart6/k3s-ansible) to set up the cluster.

The [video walkthrough](https://www.youtube.com/watch?v=CbkEWcUZ7zM) shows how the pieces fit together. For the inventory format and commands, follow the README for the version of the playbook you’re using.
