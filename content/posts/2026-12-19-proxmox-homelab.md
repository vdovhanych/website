---
title: My three-node Proxmox homelab with Ceph and Talos
date: 2026-12-19T09:00:00+01:00
summary: Three Intel NUCs, three Thunderbolt cables, and a Kubernetes database that a backup of all three VMs would miss.
tags:
  - homelab
  - proxmox
  - ceph
  - talos
  - kubernetes
categories:
  - infrastructure
---

I can back up every virtual machine in my Kubernetes cluster and still miss the database behind [Essential Invoice](https://github.com/vdovhanych/essential-invoice). The VM disks and the database live on the same three little computers, even in the same Ceph cluster. The difference is who asked Ceph for the disk.

## Three NUCs and three cables

I run Proxmox VE on three Intel NUC 12 Pro machines. They host my virtual machines and containers, and each NUC also runs one Ceph object storage daemon (OSD). That’s what makes the cluster hyperconverged. The same three boxes provide both compute and shared storage.

![Three Proxmox hosts connected in a Thunderbolt triangle. Each normally runs one Talos VM and one Ceph OSD.](/posts/images/proxmox-homelab/mesh.svg)

Each NUC has two Thunderbolt ports. With three cables I can connect every NUC directly to both of its neighbours. A fourth machine would spoil the trick. Each NUC would need a third port to keep the same layout.

I use FRRouting (FRR) with OpenFabric to route traffic across the triangle. Each host has a stable address on its loopback interface, so Ceph can use the same address whichever link carries the traffic. I also use the mesh for live migration. The regular LAN handles management and gives Corosync, the Proxmox cluster messaging service, a second path between hosts.

## What runs where

Home Assistant has its own Proxmox VM and AdGuard Home runs in an LXC container. Both depend on Proxmox, but I can take Kubernetes down for maintenance and still have DNS and home automation.

Kubernetes runs in three Talos Linux VMs, normally one per NUC. Terraform defines each VM with four virtual CPUs, 4 GiB of RAM and a 20 GiB system disk. All three are control plane nodes. I’ve enabled workload scheduling on them too, so I can use the same three VMs for my applications without keeping a separate set of workers running.

I keep one Talos machine configuration for all three nodes, with a small patch for each one. I apply those with `talosctl`. That means I can change a setting across the cluster in one place and still roll it out one node at a time.

Terraform also manages my Helm releases. MetalLB gives services addresses on the LAN, Traefik routes incoming requests, and cert-manager handles certificates. I use Prometheus and Grafana to keep an eye on the cluster.

## Where the database actually lives

Essential Invoice runs on Kubernetes. Its PostgreSQL pod runs inside a Talos VM, but the two disks involved take different paths to Ceph.

| What needs space | Who provisions it | Where it ends up |
| --- | --- | --- |
| Talos system disk | Proxmox | Ceph pool for VM disks |
| PostgreSQL data | Kubernetes via Ceph CSI | Ceph pool for application volumes |

When the Helm chart requests persistent storage, the [Ceph CSI driver](https://docs.ceph.com/en/squid/rbd/rbd-kubernetes/) creates a block device in the application pool and makes it available to the node running PostgreSQL. If Kubernetes reschedules the pod, the new node can attach the same volume once the previous node has released it.

That’s where the backup gap comes from. A Proxmox backup of the VM captures its 20 GiB system disk. The database volume never appears in the VM’s hardware configuration, so the backup skips it.

In October, while preparing for a Proxmox upgrade, I backed up nine Kubernetes volumes separately. I paused the workloads, waited for the volumes to detach, took Ceph snapshots, then brought the workloads back up. I could export the snapshots to my NAS and checksum them while the applications were already running again. The slow part of the backup didn’t have to be part of the downtime.

## When the network started three seconds too early

One reboot gave me a particularly good reason to do maintenance one host at a time. The Thunderbolt links looked fine by the time I logged in. Restarting FRR fixed the routing. The boot journal explained why.

| Time after boot | What happened |
| --- | --- |
| 6.2 seconds | The networking service finished starting. |
| 6.6 seconds | FRR tried to configure both Thunderbolt interfaces and failed. |
| 9.0 seconds | The first interface got its expected name. |
| 9.3 seconds | The second one followed. |

I added a startup check that waits for both interfaces before FRR configures them. On the next test boot, it waited 3.3 seconds. FRR started once, both neighbours appeared, and Ceph came back healthy without a manual restart.

Both of my Ceph pools keep three copies of the data and require at least two for I/O. With one NUC down, I’m already at that minimum. Taking down a second one could stall both the VM disks and the application volumes.

That’s why my last check after a reboot is about the other two machines. Can this NUC see both of its neighbours again, and has Ceph caught up? Only then do I move on to the next box.
