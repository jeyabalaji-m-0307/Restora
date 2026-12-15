import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ExternalLink,
  Instagram,
  Linkedin,
  MapPin,
  MessageCircle,
  Share2,
  Sparkles,
  Tv,
  Users,
  Youtube,
  Facebook,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  LiquidGlassTabs,
} from '../../components/crystal';
import { useToast } from '../../components/ui';
import {
  loadRestoraConnectSettings,
  type SocialPlatformDemoEntry,
  type SocialPlatformId,
} from '../../config/restoraConnectConfig';

function PlatformIcon({ id, className }: { id: SocialPlatformId; className?: string }) {
  switch (id) {
    case 'instagram':
      return <Instagram className={className} />;
    case 'facebook':
      return <Facebook className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'x':
    default:
      return <Tv className={className} />;
  }
}

export const RestoraConnectPage: React.FC = () => {
  const { toast } = useToast();
  const settings = useMemo(() => loadRestoraConnectSettings(), []);
  const [activeTab, setActiveTab] = useState('channels');
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatformDemoEntry | null>(null);
  const [followedDemoIds, setFollowedDemoIds] = useState<SocialPlatformId[]>([]);

  const visiblePlatforms = useMemo(
    () => settings.platforms.filter((p) => p.isEnabledInDemo),
    [settings.platforms]
  );

  const handleDemoFollow = (platform: SocialPlatformDemoEntry) => {
    const already = followedDemoIds.includes(platform.id);
    setFollowedDemoIds((prev) =>
      already ? prev.filter((id) => id !== platform.id) : [...prev, platform.id]
    );
    toast({
      title: already
        ? `Removed ${platform.name} preview bookmark`
        : `${platform.name} demo preview saved`,
      description:
        'Demo Mode only — no real social media account authorization or following occurred.',
      variant: 'info',
    });
  };

  const handleShareExperience = () => {
    const shareText = `Discovering curated tables and heritage dining on RESTORA — Discover. Connect. Experience. (${window.location.origin})`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(shareText);
    }
    toast({
      title: 'RESTORA experience link copied (Demo)',
      description: 'Shareable preview message copied to clipboard.',
      variant: 'success',
    });
  };

  return (
    <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      {/* Header & Clear Demo Notice */}
      <section className="space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 border border-[#6F4E37]/20 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{settings.bannerLabel}</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
              RESTORA Connect
            </h1>
            <p className="text-sm sm:text-base text-[var(--role-text-muted)] leading-relaxed">
              Explore RESTORA’s upcoming community channels, hospitality stories, and seasonal
              dining announcements. {settings.subBannerNotice}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <CrystalPrimaryButton
              leftIcon={<Share2 className="h-4 w-4" />}
              onClick={handleShareExperience}
            >
              Share RESTORA Experience
            </CrystalPrimaryButton>
            <Link
              to="/restaurants"
              className="h-10 px-4 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center"
            >
              Explore Restaurants
            </Link>
          </div>
        </div>
      </section>

      <LiquidGlassTabs
        activeId={activeTab}
        onChange={setActiveTab}
        layoutGroupId="restora-connect-tabs"
        tabs={[
          { id: 'channels', label: 'Social Channels (Demo)', count: visiblePlatforms.length },
          { id: 'stories', label: 'Hospitality Stories', count: settings.stories.length },
          {
            id: 'events',
            label: 'Events & Announcements',
            count: settings.announcements.length,
          },
        ]}
      />

      {/* Social Channels Demo Grid */}
      {activeTab === 'channels' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visiblePlatforms.map((platform) => {
            const isBookmarked = followedDemoIds.includes(platform.id);
            const hasConfiguredUrl = Boolean(platform.configuredProfileUrl.trim());
            return (
              <GlassCard
                key={platform.id}
                variant="strong"
                className="p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 rounded-2xl flex items-center justify-center text-white shadow-sm"
                        style={{ backgroundColor: platform.accentHex }}
                      >
                        <PlatformIcon id={platform.id} className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          {platform.name}
                        </h2>
                        <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                          {platform.demoModeLabel}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                      {platform.badgeText}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                    {platform.description}
                  </p>

                  {/* Social Content Preview Box */}
                  <div className="rounded-2xl p-3.5 bg-white/65 dark:bg-white/6 border border-[#6F4E37]/12 space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                      Sample Content Preview
                    </p>
                    <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {platform.contentPreviewTitle}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] leading-snug">
                      {platform.contentPreviewSnippet}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={() => handleDemoFollow(platform)}
                  >
                    {isBookmarked ? 'Saved (Demo)' : 'Follow (Demo)'}
                  </CrystalSecondaryButton>

                  {hasConfiguredUrl ? (
                    <a
                      href={platform.configuredProfileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Visit</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <CrystalPrimaryButton
                      size="sm"
                      onClick={() => setSelectedPlatform(platform)}
                    >
                      Preview (Demo)
                    </CrystalPrimaryButton>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </section>
      )}

      {/* Hospitality Stories & Community Highlights */}
      {activeTab === 'stories' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {settings.stories.map((story) => (
            <GlassCard key={story.id} variant="strong" className="p-6 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                  {story.category}
                </span>
                <span className="text-[var(--role-text-muted)]">{story.publishedLabel}</span>
              </div>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {story.title}
              </h2>
              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                {story.summary}
              </p>
              <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] flex items-center gap-1.5 pt-2">
                <MapPin className="h-3.5 w-3.5" />
                <span>{story.location}</span>
              </p>
            </GlassCard>
          ))}
        </section>
      )}

      {/* Events & Announcements */}
      {activeTab === 'events' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {settings.announcements.map((evt) => (
            <GlassCard key={evt.id} variant="strong" className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {evt.dateLabel}
                </span>
                <span className="text-[11px] font-bold text-[var(--role-text-muted)]">
                  {evt.statusLabel}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {evt.title}
              </h2>
              <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                {evt.venueName} · {evt.city}
              </p>
              <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                {evt.description}
              </p>
            </GlassCard>
          ))}
        </section>
      )}

      {/* Demo Channel Preview Modal */}
      <GlassModal
        open={Boolean(selectedPlatform)}
        onClose={() => setSelectedPlatform(null)}
        title={selectedPlatform ? `RESTORA on ${selectedPlatform.name}` : 'Channel Preview'}
        subtitle={settings.bannerLabel}
        maxWidthClass="max-w-md"
      >
        {selectedPlatform && (
          <div className="space-y-4">
            <div className="rounded-2xl p-4 bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/20 space-y-2 text-xs">
              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>{selectedPlatform.demoModeLabel}</span>
              </p>
              <p className="text-[var(--role-text-muted)] leading-relaxed">
                Official {selectedPlatform.name} profile URLs are intentionally left unconfigured
                during this frontend demonstration stage. Once verified account details are
                provided, administrators can add the official link in{' '}
                <strong>Admin Network Centre → RESTORA Connect</strong>.
              </p>
            </div>
            <CrystalPrimaryButton
              className="w-full"
              onClick={() => setSelectedPlatform(null)}
            >
              Close Preview
            </CrystalPrimaryButton>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
