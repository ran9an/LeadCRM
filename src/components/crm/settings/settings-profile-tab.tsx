"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  RiDeleteBinLine,
  RiLockPasswordLine,
  RiSave3Line,
  RiUpload2Line,
  RiUserSettingsLine,
} from "@remixicon/react";
import {
  SettingsCard,
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/application/settings/settings-rows";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import type { CrmUser } from "@/data/crm-data";
import { computeInitials } from "./settings-shared";

export function SettingsProfileTab({
  user,
  onUploadAvatar,
  onSaveProfile,
  onChangePassword,
  onSaved,
}: {
  user: CrmUser;
  onUploadAvatar: (file: File) => Promise<string>;
  onSaveProfile: (input: {
    name: string;
    initials?: string;
    avatarUrl?: string | null;
    clearAvatar?: boolean;
  }) => Promise<unknown>;
  onChangePassword: (newPassword: string) => Promise<void>;
  onSaved?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user.avatarUrl);
  const [clearAvatar, setClearAvatar] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [prevIdentity, setPrevIdentity] = useState({
    name: user.name,
    avatarUrl: user.avatarUrl,
  });

  if (
    user.name !== prevIdentity.name ||
    user.avatarUrl !== prevIdentity.avatarUrl
  ) {
    setPrevIdentity({ name: user.name, avatarUrl: user.avatarUrl });
    setName(user.name);
    setAvatarUrl(user.avatarUrl);
    setClearAvatar(false);
    setProfileError(null);
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileError("Please select a JPG, PNG, WebP, or GIF image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Profile picture must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setProfileError(null);
    try {
      const publicUrl = await onUploadAvatar(file);
      setAvatarUrl(publicUrl);
      setClearAvatar(false);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not upload profile photo.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setProfileError("Display name cannot be empty.");
      return;
    }
    setSavingProfile(true);
    setProfileError(null);
    try {
      await onSaveProfile({
        name: trimmed,
        initials: computeInitials(trimmed),
        avatarUrl: clearAvatar ? null : avatarUrl ?? null,
        clearAvatar,
      });
      onSaved?.();
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : "Could not save profile changes.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async () => {
    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (trimmed !== confirmPassword.trim()) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSavingPassword(true);
    setPasswordError(null);
    try {
      await onChangePassword(trimmed);
      setNewPassword("");
      setConfirmPassword("");
      onSaved?.();
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Could not update password.",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Identity Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar
            size="lg"
            src={clearAvatar ? undefined : avatarUrl}
            color={user.avatarColor}
            initials={computeInitials(name || user.name)}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-body-medium text-text-primary">
                {name.trim() || user.name}
              </p>
              <Chip
                variant="subtle"
                color={user.role === "Admin" ? "purple" : "blue"}
              >
                {user.role}
              </Chip>
            </div>
            <p dir="ltr" className="truncate text-body-2-regular text-text-secondary">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            aria-label="Choose profile picture file"
            onChange={handleFileChange}
          />
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiUpload2Line}
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? "Uploading…" : "Upload photo"}
          </Button>
          {avatarUrl && !clearAvatar && (
            <Button
              variant="secondary"
              size="small"
              iconOnly
              leadingIcon={RiDeleteBinLine}
              aria-label="Remove profile photo"
              title="Remove profile photo"
              onClick={() => {
                setAvatarUrl(undefined);
                setClearAvatar(true);
              }}
            />
          )}
        </div>
      </div>

      {/* Profile details */}
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel className="flex items-center gap-1.5">
          <RiUserSettingsLine className="size-4 text-foreground-icon-secondary" aria-hidden />
          <span>Profile details</span>
        </SettingsSectionLabel>
        <SettingsCard>
          <SettingsRow
            label="Display name"
            description="Shown on assigned leads, activity logs, and reports"
          >
            <Input
              aria-label="Display Name"
              size="small"
              className="w-full max-w-[240px]"
              value={name}
              onChange={(v) => {
                setName(v);
                if (profileError) setProfileError(null);
              }}
            />
          </SettingsRow>
          <SettingsRow
            label="Email address"
            description="Managed by your CRM administrator"
          >
            <span dir="ltr" className="text-body-2-regular text-text-secondary">
              {user.email}
            </span>
          </SettingsRow>
          <SettingsRow label="Save changes">
            <div className="flex items-center gap-3">
              {profileError && (
                <p className="text-caption-1-medium text-text-error-primary">
                  {profileError}
                </p>
              )}
              <Button
                variant="primary"
                size="small"
                leadingIcon={RiSave3Line}
                disabled={savingProfile || uploading}
                onClick={handleSaveProfile}
              >
                {savingProfile ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </SettingsRow>
        </SettingsCard>
      </div>

      {/* Password & Security */}
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel className="flex items-center gap-1.5">
          <RiLockPasswordLine className="size-4 text-foreground-icon-secondary" aria-hidden />
          <span>Security &amp; Password</span>
        </SettingsSectionLabel>
        <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="New Password"
              type="password"
              placeholder="Min 6 characters"
              value={newPassword}
              onChange={(v) => {
                setNewPassword(v);
                if (passwordError) setPasswordError(null);
              }}
            />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(v) => {
                setConfirmPassword(v);
                if (passwordError) setPasswordError(null);
              }}
            />
          </div>
          {passwordError && (
            <p className="text-caption-1-medium text-text-error-primary">
              {passwordError}
            </p>
          )}
          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiLockPasswordLine}
              disabled={savingPassword || !newPassword}
              onClick={handlePasswordSubmit}
            >
              {savingPassword ? "Updating…" : "Update password"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
