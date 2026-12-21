---
title: My three-node Proxmox homelab with Ceph and Talos
date: 2026-12-19T09:00:00+01:00
lastmod: 2026-12-21
summary: How I wired three Intel NUCs together and what I run in Proxmox and Kubernetes at home.
tags:
  - homelab
  - proxmox
  - ceph
  - talos
  - kubernetes
categories:
  - infrastructure
---

I’ve got three Intel NUC 12 Pros running Proxmox VE at home. Each one has two Thunderbolt ports, which happens to be exactly how many other NUCs I have.

So I plugged them straight into each other.

![Three Proxmox hosts connected in a Thunderbolt triangle. Each normally runs one Talos VM and one Ceph OSD.](/posts/images/proxmox-homelab/mesh.svg)

I use those links for Ceph traffic and for moving running VMs between hosts. FRRouting handles the routing with OpenFabric. Management stays on my regular LAN, which also gives Corosync a second path between the nodes.

Each NUC contributes one disk to Ceph and runs one Ceph OSD alongside the VMs and containers. That’s my entire hyperconverged setup. If I want to move a VM to another NUC, its disk is already accessible from there.

## Kubernetes on Talos

I normally run one Talos VM per NUC. Each gets 4 vCPUs, 4 GiB of RAM and a 20 GiB system disk. All three are Kubernetes control plane nodes, and I let them run application pods too. For what I run at home, I’m happy to skip the extra worker VMs.

I keep a single Talos config in Git with a small patch for each node. I use `talosctl` to apply changes and Terraform to manage the VMs and Helm releases.

One of the apps I host here is [Essential Invoice](https://github.com/vdovhanych/essential-invoice), my invoicing app for Czech freelancers. It uses PostgreSQL, and the database gets its own volume from the same Ceph cluster that holds the Talos VM disks. I keep the two in separate pools. The [Ceph CSI driver](https://docs.ceph.com/en/squid/rbd/rbd-kubernetes/) handles the Kubernetes volumes, so the data can follow the pod to another node.

I also run MetalLB, Traefik and cert-manager in Kubernetes, along with Prometheus and Grafana for monitoring.

## What I keep outside Kubernetes

Home Assistant gets its own VM in Proxmox. AdGuard Home runs in an LXC container.

I like being able to take the whole Kubernetes cluster down and still have DNS and home automation working. Especially DNS. It’s a lot easier to look up what I just broke.
