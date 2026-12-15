import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Globe2, RotateCcw, Save, Share2 } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassSwitch,
} from '../crystal';
import { useToast } from '../ui';
import {
  DEFAULT_RESTORA_CONNECT_SETTINGS,
  loadRestoraConnectSettings,
  saveRestoraConnectSettings,
  type RestoraConnectSettings,
  type SocialPlatformId,
} from '../../config/restoraConnectConfig';

export const AdminRestoraConnectPanel: React.FC = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<RestoraConnectSettings>(() =>
    loadRestoraConnectSettings()
  );

  const updatePlatform = (
    id: SocialPlatformId,
    patch: { configuredProfileUrl?: string; isEnabledInDemo?: boolean; demoModeLabel?: string }
  ) => {
    setSettings((prev) => ({
      ...prev,
      platforms: prev.platforms.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleSave = () => {
    saveRestoraConnectSettings(settings);
    toast({
      title: 'RESTORA Connect configuration saved (Demo)',
      description: 'Updated local demonstration social profile configuration.',
      variant: 'success',
    });
  };

  const handleReset = () => {
    setSettings(DEFAULT_RESTORA_CONNECT_SETTINGS);
    saveRestoraConnectSettings(DEFAULT_RESTORA_CONNECT_SETTINGS);
    toast({
      title: 'Restored default demo social settings',
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6" data-testid="admin-restora-connect-panel">
      <GlassCard variant="strong" className="p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Share2 className="h-3.5 w-3.5" />
              <span>{settings.bannerLabel}</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              RESTORA Connect · Social Profile Configuration
            </h2>
            <p className="text-xs text-[var(--role-text-muted)] max-w-2xl">
              Manage demonstration social channel previews and configure future official profile
              URLs from one central settings registry. No live OAuth or automated social publishing
              is active in this demo build.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/connect"
              className="h-9 px-3.5 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center gap-1.5"
            >
              <span>Open Customer Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleReset}
            >
              Reset Defaults
            </CrystalSecondaryButton>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Save className="h-3.5 w-3.5" />}
              onClick={handleSave}
            >
              Save Config
            </CrystalPrimaryButton>
          </div>
        </div>

        <GlassInput
          label="Customer Banner Label"
          value={settings.bannerLabel}
          onChange={(e) => setSettings((prev) => ({ ...prev, bannerLabel: e.target.value }))}
        />
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {settings.platforms.map((platform) => (
          <GlassCard key={platform.id} variant="strong" className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {platform.name}
                </h3>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {platform.configuredProfileUrl.trim()
                    ? 'Future URL Configured (Local Demo)'
                    : platform.demoModeLabel}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-[var(--role-text-muted)]">
                  {platform.isEnabledInDemo ? 'Visible' : 'Hidden'}
                </span>
                <LiquidGlassSwitch
                  checked={platform.isEnabledInDemo}
                  onChange={(checked) => updatePlatform(platform.id, { isEnabledInDemo: checked })}
                  aria-label={`Toggle ${platform.name} demo visibility`}
                />
              </div>
            </div>

            <GlassInput
              label="Future Official Profile URL (Leave blank for Demo Mode)"
              value={platform.configuredProfileUrl}
              onChange={(e) =>
                updatePlatform(platform.id, { configuredProfileUrl: e.target.value })
              }
              placeholder={`https://${platform.id}.com/... (leave empty until verified)`}
              leftIcon={<Globe2 className="h-4 w-4" />}
            />

            <GlassInput
              label="Demo Status Label"
              value={platform.demoModeLabel}
              onChange={(e) => updatePlatform(platform.id, { demoModeLabel: e.target.value })}
            />
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
