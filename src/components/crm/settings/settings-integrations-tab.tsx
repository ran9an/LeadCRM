"use client";

import { useState } from "react";
import {
  RiCheckLine,
  RiFileCopyLine,
  RiSave3Line,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { toast } from "@/components/base/toast/toast";
import {
  GoogleAdsTabLogo,
  MetaTabLogo,
  SourceChip,
  SourceLogo,
  WebsiteTabLogo,
  WhatsAppTabLogo,
} from "@/components/crm/source-badge";
import {
  BASE_ORIGIN,
  PHP_WEBSITE_SNIPPET,
  UTM_HEAD_SNIPPET,
  type MetaIntegrationState,
  type WebhookHealth,
} from "./settings-shared";

export function SettingsIntegrationsTab({
  metaConfig,
  onSaveMetaConfig,
  onHealthUpdate,
  onSaved,
}: {
  metaConfig?: MetaIntegrationState;
  onSaveMetaConfig?: (next: MetaIntegrationState) => Promise<void>;
  onHealthUpdate: (updater: (prev: WebhookHealth | null) => WebhookHealth | null) => void;
  onSaved?: () => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appId, setAppId] = useState(metaConfig?.appId ?? "");
  const [appSecret, setAppSecret] = useState(metaConfig?.appSecret ?? "");
  const [verifyToken, setVerifyToken] = useState(
    metaConfig?.verifyToken ?? "aloka_meta_verify_2026",
  );
  const [pageId, setPageId] = useState(metaConfig?.pageId ?? "");
  const [pageName, setPageName] = useState(metaConfig?.pageName ?? "");
  const [pageAccessToken, setPageAccessToken] = useState(
    metaConfig?.pageAccessToken ?? "",
  );
  const [prevMetaConfig, setPrevMetaConfig] = useState(metaConfig);
  const [savingMeta, setSavingMeta] = useState(false);

  if (metaConfig !== prevMetaConfig) {
    setPrevMetaConfig(metaConfig);
    setAppId(metaConfig?.appId ?? "");
    setAppSecret(metaConfig?.appSecret ?? "");
    if (metaConfig?.verifyToken) setVerifyToken(metaConfig.verifyToken);
    setPageId(metaConfig?.pageId ?? "");
    setPageName(metaConfig?.pageName ?? "");
    setPageAccessToken(metaConfig?.pageAccessToken ?? "");
  }

  const copyText = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
      toast.success(`${label} copied`);
    } catch {
      toast.info(label, { description: value });
    }
  };

  const handleSaveMeta = async () => {
    if (!onSaveMetaConfig) return;
    setSavingMeta(true);
    try {
      await onSaveMetaConfig({
        appId,
        appSecret,
        verifyToken,
        pageId,
        pageName,
        pageAccessToken,
      });
      onHealthUpdate((prev) =>
        prev
          ? {
              ...prev,
              metaConfigured: Boolean(
                verifyToken.trim() && pageAccessToken.trim(),
              ),
            }
          : prev,
      );
      onSaved?.();
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <p className="text-body-2-regular text-text-secondary">
        Follow each source tab below to connect directly—no external automation platform required. Reference copy saved in{" "}
        <code dir="ltr">docs/LEAD_FLOW_SETUP_GUIDE.md</code>.
      </p>

      <Tabs defaultSelectedKey="website">
        <TabList aria-label="Native CRM integration setup guides">
          <Tab id="website" icon={WebsiteTabLogo}>
            Website Forms
          </Tab>
          <Tab id="portals">
            <span className="inline-flex items-center -space-x-1" aria-hidden>
              <SourceLogo source="Magicbricks" size="xs" />
              <SourceLogo source="99acres" size="xs" />
              <SourceLogo source="Housing.com" size="xs" />
            </span>
            <span>Portals</span>
          </Tab>
          <Tab id="meta" icon={MetaTabLogo}>
            Meta Ads
          </Tab>
          <Tab id="google" icon={GoogleAdsTabLogo}>
            Google Ads
          </Tab>
          <Tab id="whatsapp" icon={WhatsAppTabLogo}>
            WhatsApp / OpenWA
          </Tab>
        </TabList>

        {/* Website Forms */}
        <TabPanel id="website">
          <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                  <SourceLogo source="Website" size="md" />
                  <span>
                    Connect alokadevelopers.com &amp; greencounty.alokadevelopers.com
                  </span>
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Supported natively for Fluent Forms, WPForms, Gravity Forms, Elementor Pro Webhooks, Contact Form 7, or custom PHP forms via{" "}
                  <code dir="ltr">POST /api/webhooks/website</code>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={
                    copiedId === "web-url" ? RiCheckLine : RiFileCopyLine
                  }
                  onClick={() =>
                    copyText(
                      "web-url",
                      `${BASE_ORIGIN}/api/webhooks/website?secret=YOUR_CRM_WEBHOOK_SECRET`,
                      "Website Webhook URL",
                    )
                  }
                >
                  {copiedId === "web-url" ? "Copied" : "Copy URL"}
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={
                    copiedId === "php-web" ? RiCheckLine : RiFileCopyLine
                  }
                  onClick={() =>
                    copyText("php-web", PHP_WEBSITE_SNIPPET, "PHP cURL snippet")
                  }
                >
                  {copiedId === "php-web" ? "Copied" : "Copy PHP"}
                </Button>
              </div>
            </div>

            <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
              <li>
                In WordPress (Elementor / WPForms / Fluent Forms / Gravity Forms), open{" "}
                <strong>Form Settings → Webhooks</strong> and select method{" "}
                <strong>POST</strong>, format <strong>JSON</strong> (or form-encoded).
              </li>
              <li>
                Paste <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/website</code>{" "}
                (append <code dir="ltr">?project=Aloka+Green+County</code> on Green County landing pages) and set header{" "}
                <code dir="ltr">x-webhook-secret</code>.
              </li>
              <li>
                Map fields <code dir="ltr">name</code>, <code dir="ltr">phone</code>,{" "}
                <code dir="ltr">email</code>, <code dir="ltr">city</code>,{" "}
                <code dir="ltr">project</code>, <code dir="ltr">message</code>.
              </li>
            </ol>

            <Divider />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-caption-1-semibold text-text-primary">
                  Optional: Google Ads / UTM Attribution Capture Snippet (&lt;head&gt;)
                </h4>
                <p className="text-caption-1-regular text-text-tertiary">
                  Paste in your site&apos;s <code dir="ltr">&lt;head&gt;</code> and add hidden inputs (<code dir="ltr">utm_source</code>, <code dir="ltr">utm_campaign</code>, <code dir="ltr">utm_term</code>, <code dir="ltr">utm_content</code>, <code dir="ltr">gclid</code>).
                </p>
              </div>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={copiedId === "utm" ? RiCheckLine : RiFileCopyLine}
                onClick={() =>
                  copyText("utm", UTM_HEAD_SNIPPET, "UTM <head> snippet")
                }
              >
                {copiedId === "utm" ? "Copied" : "Copy UTM"}
              </Button>
            </div>
            <pre
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-separator-border bg-background-primary-default p-3 text-caption-1-regular text-text-secondary"
            >
              {UTM_HEAD_SNIPPET}
            </pre>
          </div>
        </TabPanel>

        {/* Property Portals */}
        <TabPanel id="portals">
          <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div>
              <h3 className="text-body-medium text-text-primary">
                Connect Magicbricks, 99acres &amp; Housing.com Directly
              </h3>
              <p className="text-caption-1-regular text-text-tertiary">
                Paste each portal&apos;s dedicated URL inside its CRM Lead Distribution settings—zero intermediary tools needed.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3">
                <div className="flex flex-col gap-2">
                  <SourceChip source="Magicbricks" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Open Magicbricks CRM → <strong>Settings → Lead Distribution</strong>.<br />
                    2. Click <strong>Add a CRM integration</strong>.<br />
                    3. Paste URL below, choose format <strong>JSON</strong>, and Save.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={
                    copiedId === "mb-url" ? RiCheckLine : RiFileCopyLine
                  }
                  onClick={() =>
                    copyText(
                      "mb-url",
                      `${BASE_ORIGIN}/api/webhooks/magicbricks?secret=YOUR_CRM_WEBHOOK_SECRET`,
                      "Magicbricks Webhook URL",
                    )
                  }
                >
                  {copiedId === "mb-url" ? "Copied" : "Copy URL"}
                </Button>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3">
                <div className="flex flex-col gap-2">
                  <SourceChip source="99acres" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Open My99acres / request CRM Push activation with your account manager.<br />
                    2. Set Method <strong>POST JSON</strong> (or GET callback).<br />
                    3. Paste the URL below and test one listing inquiry.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={
                    copiedId === "99-url" ? RiCheckLine : RiFileCopyLine
                  }
                  onClick={() =>
                    copyText(
                      "99-url",
                      `${BASE_ORIGIN}/api/webhooks/99acres?secret=YOUR_CRM_WEBHOOK_SECRET`,
                      "99acres Webhook URL",
                    )
                  }
                >
                  {copiedId === "99-url" ? "Copied" : "Copy URL"}
                </Button>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3">
                <div className="flex flex-col gap-2">
                  <SourceChip source="Housing.com" className="self-start" />
                  <p className="text-caption-1-regular text-text-secondary">
                    1. Share this dedicated URL with your Housing.com CRM integration team.<br />
                    2. Format <strong>JSON</strong> (name, phone, email, project).<br />
                    3. Leads appear instantly tagged as <strong>Housing.com</strong>.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={
                    copiedId === "hs-url" ? RiCheckLine : RiFileCopyLine
                  }
                  onClick={() =>
                    copyText(
                      "hs-url",
                      `${BASE_ORIGIN}/api/webhooks/housing?secret=YOUR_CRM_WEBHOOK_SECRET`,
                      "Housing.com Webhook URL",
                    )
                  }
                >
                  {copiedId === "hs-url" ? "Copied" : "Copy URL"}
                </Button>
              </div>
            </div>
          </div>
        </TabPanel>

        {/* Meta Lead Ads Direct */}
        <TabPanel id="meta">
          <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                  <SourceLogo source="Meta Ads" size="md" />
                  <span>
                    Facebook &amp; Instagram Lead Ads (Meta Graph API)
                  </span>
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Meta posts <code dir="ltr">leadgen_id</code> directly to{" "}
                  <code dir="ltr">/api/webhooks/meta</code>; our server pulls name, phone, email, and campaign from Meta Graph API automatically.
                </p>
              </div>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={
                  copiedId === "meta-cb" ? RiCheckLine : RiFileCopyLine
                }
                onClick={() =>
                  copyText(
                    "meta-cb",
                    `${BASE_ORIGIN}/api/webhooks/meta`,
                    "Meta Callback URL",
                  )
                }
              >
                {copiedId === "meta-cb" ? "Copied" : "Copy URL"}
              </Button>
            </div>

            <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
              <li>
                <strong>Parallel 2nd Meta App (keeps n8n untouched):</strong> In{" "}
                <strong>Meta for Developers</strong>, create a dedicated CRM Business App, add product{" "}
                <strong>Webhooks</strong> (Page subscription → field{" "}
                <code dir="ltr">leadgen</code>), paste Callback URL{" "}
                <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/meta</code> and your Verify Token below.
              </li>
              <li>
                In <strong>Meta Business Suite → Settings → Apps</strong>, add your App ID to your Business Manager.
              </li>
              <li>
                In <strong>Meta Business Suite → Leads Access</strong>, grant your App permission (<code dir="ltr">leads_retrieval</code>, <code dir="ltr">pages_manage_metadata</code>, and <code dir="ltr">ads_read</code>).
              </li>
              <li>
                Save credentials below, then send a test lead using Meta&apos;s{" "}
                <strong>Lead Ads Testing Tool</strong>.
              </li>
            </ol>

            <Divider />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Meta App ID"
                placeholder="e.g. 1367180000006384"
                value={appId}
                onChange={setAppId}
              />
              <Input
                label="Meta App Secret (X-Hub-Signature-256)"
                type="password"
                placeholder="Optional recommended secret"
                value={appSecret}
                onChange={setAppSecret}
              />
              <Input
                label="Webhook Verify Token"
                placeholder="Matches hub.verify_token in Meta App"
                value={verifyToken}
                onChange={setVerifyToken}
              />
              <Input
                label="Connected Facebook Page Name / ID"
                placeholder="e.g. Aloka Developers Official"
                value={pageName}
                onChange={setPageName}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Long-Lived Page Access Token"
                  type="password"
                  placeholder="Paste Meta Page Access Token with leads_retrieval permission"
                  value={pageAccessToken}
                  onChange={setPageAccessToken}
                />
              </div>
            </div>

            {onSaveMetaConfig && (
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="small"
                  leadingIcon={RiSave3Line}
                  disabled={savingMeta}
                  onClick={handleSaveMeta}
                >
                  {savingMeta ? "Saving…" : "Save Meta Credentials"}
                </Button>
              </div>
            )}
          </div>
        </TabPanel>

        {/* Google Ads */}
        <TabPanel id="google">
          <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                  <SourceLogo source="Google Ads" size="md" />
                  <span>Google Ads Lead Form Direct Webhook</span>
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Paste directly into Google Ads → Campaigns → Assets → Lead Form → Webhook integration. Server unpacks{" "}
                  <code dir="ltr">user_column_data</code> automatically.
                </p>
              </div>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={
                  copiedId === "gads-url" ? RiCheckLine : RiFileCopyLine
                }
                onClick={() =>
                  copyText(
                    "gads-url",
                    `${BASE_ORIGIN}/api/webhooks/google-ads`,
                    "Google Ads Webhook URL",
                  )
                }
              >
                {copiedId === "gads-url" ? "Copied" : "Copy URL"}
              </Button>
            </div>
            <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
              <li>
                <strong>Webhook URL:</strong>{" "}
                <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/google-ads</code>
              </li>
              <li>
                <strong>Key:</strong> Enter your{" "}
                <code dir="ltr">CRM_WEBHOOK_SECRET</code> (Google sends this automatically as{" "}
                <code dir="ltr">google_key</code>).
              </li>
              <li>
                Click <strong>Send test data</strong> in Google Ads and check Settings → Webhook Logs.
              </li>
            </ol>
          </div>
        </TabPanel>

        {/* WhatsApp / OpenWA */}
        <TabPanel id="whatsapp">
          <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-body-medium text-text-primary">
                  <SourceLogo source="WhatsApp" size="md" />
                  <span>OpenWA Gateway (CTWA Ads) &amp; WhatsApp Cloud API</span>
                </h3>
                <p className="text-caption-1-regular text-text-tertiary">
                  Forward inbound OpenWA messages (including Meta Click-to-WhatsApp{" "}
                  <code dir="ltr">ctwaContext.sourceId</code>) or connect Meta WhatsApp Cloud API directly to{" "}
                  <code dir="ltr">/api/webhooks/whatsapp</code>.
                </p>
              </div>
              <Button
                variant="secondary"
                size="small"
                leadingIcon={
                  copiedId === "wa-url" ? RiCheckLine : RiFileCopyLine
                }
                onClick={() =>
                  copyText(
                    "wa-url",
                    `${BASE_ORIGIN}/api/webhooks/whatsapp?secret=YOUR_CRM_WEBHOOK_SECRET`,
                    "WhatsApp / OpenWA Webhook URL",
                  )
                }
              >
                {copiedId === "wa-url" ? "Copied" : "Copy URL"}
              </Button>
            </div>
            <ol className="list-inside list-decimal space-y-1.5 text-caption-1-regular text-text-secondary">
              <li>
                <strong>OpenWA VPS Gateway (Click-to-WhatsApp Ads):</strong> Forward{" "}
                <code dir="ltr">onMessage</code> webhooks to{" "}
                <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/whatsapp</code> with header{" "}
                <code dir="ltr">x-webhook-secret</code>. When{" "}
                <code dir="ltr">ctwaContext.sourceId</code> is present, campaign attribution is resolved via Meta Graph API automatically.
              </li>
              <li>
                <strong>WhatsApp Cloud API (optional):</strong> In Meta Developer App →{" "}
                <strong>WhatsApp → Configuration → Webhook</strong>, set Callback URL to{" "}
                <code dir="ltr">https://crm.alokadevelopers.com/api/webhooks/whatsapp</code>, Verify Token matching your secret, and subscribe to{" "}
                <strong>messages</strong>.
              </li>
              <li>
                Organic WhatsApp chats create or update leads tagged{" "}
                <strong>WhatsApp</strong> (<code dir="ltr">Direct WhatsApp</code>).
              </li>
            </ol>
          </div>
        </TabPanel>
      </Tabs>
    </div>
  );
}
