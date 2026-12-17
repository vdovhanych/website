---
title: Managing Cloudflare DNS with Terraform
date: 2023-04-24 09:00:00
lastmod: 2026-12-17
summary: How I manage two MX records for the same domain with Terraform and the Cloudflare v5 provider.
tags:
    - terraform
    - dns
    - cloudflare
categories:
    - automation
keywords:
    - terraform
    - cloudflare
    - dns
---

I ran into a small problem when I moved DNS records into Terraform. I wanted two mail servers for `example.com`, each with a different priority. Both MX records have the same DNS name, so using that name as a map key only leaves room for one of them.

My first version added suffixes like `--0` and `--1` to the keys and stripped them off with `split`. It’s simpler to give each record a permanent key like `mail_primary` and keep the DNS name in its own field. That way, I can change the priority or the mail server without changing the address Terraform uses to track the record.

**Updated December 2026.** This example uses the Cloudflare v5 provider. If you already manage records with v4, [review Cloudflare’s migration instructions](https://developers.cloudflare.com/changelog/post/2026-04-24-tf-migrate-tool-released/) before changing your configuration. The resource type changed from `cloudflare_record` to `cloudflare_dns_record`, and `value` became `content`. Changing module keys also changes resource addresses, so check the plan for unexpected replacements.

## A module for one zone

Save this as `modules/cloudflare-records/main.tf`. The module takes a zone ID and a map of records. Terraform 1.3 or later supports the optional fields here. I leave the proxy off by default and turn it on explicitly for web traffic.

```hcl
terraform {
  required_version = ">= 1.3"
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

variable "zone_id" {
  type = string
}

variable "records" {
  type = map(object({
    name     = string
    type     = string
    content  = string
    proxied  = optional(bool, false)
    priority = optional(number)
  }))
}

resource "cloudflare_dns_record" "this" {
  for_each = var.records

  zone_id  = var.zone_id
  name     = each.value.name
  type     = each.value.type
  content  = each.value.content
  proxied  = each.value.proxied
  priority = each.value.priority
  ttl      = 1
}
```

Cloudflare uses `ttl = 1` for automatic TTL. The optional `priority` is null for the A, CNAME, and TXT records, so Terraform leaves it unset.

## Two mail servers, one domain

In the root `main.tf`, I pass the zone ID directly and keep the records together. The two MX entries share a name, but Terraform tracks them separately as `this["mail_primary"]` and `this["mail_backup"]`. The lower number gives the primary mail server preference.

```hcl
terraform {
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

variable "zone_id" {
  type = string
}

module "dns" {
  source  = "./modules/cloudflare-records"
  zone_id = var.zone_id

  records = {
    website = {
      name    = "example.com"
      type    = "A"
      content = "192.0.2.10"
      proxied = true
    }
    www = {
      name    = "www.example.com"
      type    = "CNAME"
      content = "example.com"
      proxied = true
    }
    mail_primary = {
      name     = "example.com"
      type     = "MX"
      content  = "mx1.example.net"
      priority = 10
    }
    mail_backup = {
      name     = "example.com"
      type     = "MX"
      content  = "mx2.example.net"
      priority = 20
    }
    verification = {
      name    = "example.com"
      type    = "TXT"
      content = "\"example-verification-token\""
    }
  }
}
```

## Check the plan

Run `terraform init` and `terraform validate` from the root directory to check the configuration. To plan against a real zone, replace the example names, IP, and verification token. Set `TF_VAR_zone_id` to your zone ID and supply the provider token through `CLOUDFLARE_API_TOKEN`.

If the records already exist in Cloudflare, [import them into Terraform](https://developers.cloudflare.com/terraform/advanced-topics/import-cloudflare-resources/) first. Run `terraform plan` and check that each planned change matches what you intend to do. For a new, empty zone, this example should propose five records, including both MX entries.
