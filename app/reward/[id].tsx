import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { RewardLocationMap } from '@/components/RewardLocationMap';
import { ActionButton, AppScreen, Card, IconButton, Pill, SectionTitle, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { rewards } from '@/data/missions';
import type { RewardLocation, RewardRedeemResult } from '@/types';

export default function RewardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stats, redeemedRewards, redeemReward } = useApp();
  const reward = rewards.find((item) => item.id === id);
  const existing = redeemedRewards.find((item) => item.rewardId === id);
  const [selectedId, setSelectedId] = useState(reward?.locations[0]?.id ?? '');
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [result, setResult] = useState<RewardRedeemResult | null>(null);
  const selected = reward?.locations.find((location) => location.id === selectedId) ?? reward?.locations[0];
  const redemptionLocation = reward?.locations.find((location) => location.id === existing?.locationId);

  const canAfford = !!reward && stats.points >= reward.points;
  const missingPoints = reward ? Math.max(0, reward.points - stats.points) : 0;

  const formattedDate = useMemo(() => {
    if (!existing) return '';
    return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(existing.redeemedAt));
  }, [existing]);

  if (!reward) {
    return (
      <AppScreen>
        <View style={styles.header}><IconButton icon="arrow-back" label="Geri dön" onPress={() => router.back()} /><Text style={styles.headerTitle}>Ödül bulunamadı</Text></View>
        <Card><Text style={styles.bodyText}>Bu ödül artık katalogda bulunmuyor.</Text></Card>
      </AppScreen>
    );
  }

  const openDirections = async (location: RewardLocation) => {
    const label = encodeURIComponent(location.name);
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${location.latitude},${location.longitude}`,
      android: `geo:${location.latitude},${location.longitude}?q=${location.latitude},${location.longitude}(${label})`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}`,
    });
    if (url) await Linking.openURL(url);
  };

  const approveRedemption = () => {
    if (!selected) return;
    const nextResult = redeemReward(reward.id, selected.id);
    setResult(nextResult);
  };

  return (
    <AppScreen contentStyle={styles.content}>
      <View style={styles.header}>
        <IconButton icon="arrow-back" label="Ödül kataloğuna dön" onPress={() => router.back()} />
        <View style={styles.headerCopy}>
          <Text style={styles.headerEyebrow}>ÖDÜL DETAYI</Text>
          <Text style={styles.headerTitle}>Ödülünü incele</Text>
        </View>
        <Pill label={`${stats.points.toLocaleString('tr-TR')} puan`} icon="sparkles" color={Colors.navy} backgroundColor={Colors.limeSoft} />
      </View>

      <View style={[styles.hero, { backgroundColor: `${reward.color}18` }]}>
        <View style={[styles.heroIcon, { backgroundColor: `${reward.color}25` }]}>
          <Ionicons name={reward.icon as IconName} size={42} color={reward.color} />
        </View>
        <View style={styles.heroCopy}>
          <Pill label={existing ? 'Kullanıldı' : canAfford ? 'Kullanıma hazır' : 'Puan biriktir'} icon={existing ? 'checkmark-circle' : canAfford ? 'lock-open-outline' : 'lock-closed-outline'} color={existing || canAfford ? Colors.greenDark : Colors.muted} backgroundColor={existing || canAfford ? Colors.greenSoft : Colors.surfaceMuted} />
          <Text style={styles.rewardTitle}>{reward.title}</Text>
          <Text style={styles.rewardPartner}>{reward.partner}</Text>
          <Text style={styles.rewardDescription}>{reward.description}</Text>
        </View>
        <View style={styles.priceBlock}>
          <Text style={[styles.priceValue, { color: reward.color }]}>{reward.points.toLocaleString('tr-TR')}</Text>
          <Text style={styles.priceLabel}>puan</Text>
        </View>
      </View>

      {existing ? (
        <View style={styles.codeCard}>
          <View style={styles.codeIcon}><Ionicons name="ticket-outline" size={28} color={Colors.navy} /></View>
          <View style={styles.codeCopy}>
            <Text style={styles.codeEyebrow}>KULLANIM KODUN</Text>
            <Text selectable style={styles.codeValue}>{existing.code}</Text>
            <Text style={styles.codeMeta}>{redemptionLocation?.name} • {formattedDate}</Text>
          </View>
          <Ionicons name="checkmark-circle" size={28} color={Colors.green} />
        </View>
      ) : null}

      <View style={styles.sectionGroup}>
        <SectionTitle title="Nerede kullanabilirsin?" />
        <Text style={styles.sectionSubtitle}>Haritadaki bir ödül noktasına dokun veya aşağıdaki listeden seçim yap.</Text>
        <View style={styles.mapCard}>
          <RewardLocationMap locations={reward.locations} selectedId={selected?.id ?? ''} color={reward.color} onSelect={(location) => setSelectedId(location.id)} />
        </View>
        <View style={styles.locationList}>
          {reward.locations.map((location, index) => {
            const active = location.id === selected?.id;
            return (
              <Pressable key={location.id} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => setSelectedId(location.id)} style={({ pressed }) => [styles.locationCard, active && { borderColor: reward.color, backgroundColor: `${reward.color}0D` }, pressed && styles.pressed]}>
                <View style={[styles.locationIndex, { backgroundColor: active ? reward.color : Colors.surfaceMuted }]}><Text style={[styles.locationIndexText, active && { color: Colors.white }]}>{index + 1}</Text></View>
                <View style={styles.locationCopy}>
                  <Text style={styles.locationName}>{location.name}</Text>
                  <Text style={styles.locationAddress}>{location.address}</Text>
                  <View style={styles.locationMeta}><Ionicons name="time-outline" size={13} color={Colors.muted} /><Text style={styles.locationMetaText}>{location.openingHours}</Text><Text style={styles.metaDot}>•</Text><Text style={styles.locationMetaText}>{location.distanceKm.toLocaleString('tr-TR')} km</Text></View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`${location.name} için yol tarifi al`} onPress={() => void openDirections(location)} style={styles.directionsButton}><Ionicons name="navigate-outline" size={20} color={Colors.blue} /></Pressable>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionGroup}>
        <SectionTitle title="Koşullar ve kullanım" />
        <Card style={styles.termsCard}>
          <InfoLine icon="calendar-outline" title="Geçerlilik" text={reward.validity} />
          {reward.terms.map((term, index) => <InfoLine key={term} icon={index === 0 ? 'ticket-outline' : 'checkmark-outline'} title={index === 0 ? 'Kullanım koşulları' : undefined} text={term} />)}
        </Card>
      </View>

      <Card style={styles.checkoutCard}>
        <View style={styles.checkoutCopy}>
          <Text style={styles.checkoutLabel}>{existing ? 'Ödül kullanıldı' : canAfford ? 'Kullanım sonrası bakiye' : 'Eksik puan'}</Text>
          <Text style={styles.checkoutValue}>
            {existing ? existing.code : canAfford ? `${(stats.points - reward.points).toLocaleString('tr-TR')} puan` : `${missingPoints.toLocaleString('tr-TR')} puan`}
          </Text>
        </View>
        <ActionButton
          label={existing ? 'Ödül kullanıldı' : canAfford ? 'Ödülü kullan' : `${missingPoints.toLocaleString('tr-TR')} puan gerekli`}
          icon={existing ? 'checkmark-circle' : canAfford ? 'gift-outline' : 'lock-closed-outline'}
          disabled={!!existing || !canAfford}
          onPress={() => { setResult(null); setConfirmVisible(true); }}
          style={styles.checkoutButton}
        />
      </Card>

      <Modal visible={confirmVisible} transparent animationType="fade" onRequestClose={() => setConfirmVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {result?.ok ? (
              <>
                <View style={styles.successIcon}><Ionicons name="checkmark" size={34} color={Colors.white} /></View>
                <Text style={styles.modalTitle}>Ödülün hazır</Text>
                <Text style={styles.modalText}>{reward.points.toLocaleString('tr-TR')} puan düşüldü. Kodu seçtiğin noktada göster.</Text>
                <View style={styles.modalCode}><Text style={styles.modalCodeLabel}>KULLANIM KODU</Text><Text selectable style={styles.modalCodeValue}>{result.redemption.code}</Text></View>
                <ActionButton label="Tamam" icon="checkmark-circle-outline" onPress={() => setConfirmVisible(false)} />
              </>
            ) : (
              <>
                <View style={[styles.confirmIcon, { backgroundColor: `${reward.color}20` }]}><Ionicons name={reward.icon as IconName} size={32} color={reward.color} /></View>
                <Text style={styles.modalTitle}>Ödülü kullanmak istiyor musun?</Text>
                <Text style={styles.modalText}><Text style={styles.modalStrong}>{reward.points.toLocaleString('tr-TR')} puan</Text> hesabından düşülecek ve seçim daha sonra geri alınamayacak.</Text>
                <View style={styles.selectedLocation}><Ionicons name="location" size={19} color={reward.color} /><View style={styles.locationCopy}><Text style={styles.selectedLocationTitle}>{selected?.name}</Text><Text style={styles.selectedLocationText}>{selected?.address}</Text></View></View>
                <View style={styles.modalActions}><ActionButton label="Vazgeç" variant="ghost" onPress={() => setConfirmVisible(false)} style={styles.modalAction} /><ActionButton label="Onayla" icon="gift-outline" onPress={approveRedemption} style={styles.modalAction} /></View>
                {result && !result.ok ? <Text style={styles.errorText}>{result.message}</Text> : null}
              </>
            )}
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

function InfoLine({ icon, title, text }: { icon: IconName; title?: string; text: string }) {
  return <View style={styles.infoLine}><View style={styles.infoIcon}><Ionicons name={icon} size={17} color={Colors.greenDark} /></View><View style={styles.infoCopy}>{title ? <Text style={styles.infoTitle}>{title}</Text> : null}<Text style={styles.infoText}>{text}</Text></View></View>;
}

const styles = StyleSheet.create({
  content: { gap: Spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headerCopy: { flex: 1, gap: 2 },
  headerEyebrow: { fontSize: 9, lineHeight: 12, color: Colors.greenDark, fontWeight: '800', letterSpacing: 1.05 },
  headerTitle: { ...Typography.h2, color: Colors.ink },
  hero: { position: 'relative', minHeight: 280, borderRadius: Radius.xl, padding: Spacing.xxl, gap: Spacing.lg, overflow: 'hidden' },
  heroIcon: { width: 76, height: 76, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  heroCopy: { gap: 7, paddingRight: 70 },
  rewardTitle: { ...Typography.h1, color: Colors.ink, letterSpacing: -0.5 },
  rewardPartner: { ...Typography.bodyStrong, color: Colors.inkSoft },
  rewardDescription: { ...Typography.body, color: Colors.muted },
  priceBlock: { position: 'absolute', right: 20, top: 24, alignItems: 'center' },
  priceValue: { fontSize: 24, lineHeight: 29, fontWeight: '900' },
  priceLabel: { ...Typography.small, color: Colors.muted },
  codeCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: 18, borderRadius: Radius.lg, backgroundColor: Colors.limeSoft, borderWidth: 1, borderColor: '#DCEABF' },
  codeIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: Colors.lime, alignItems: 'center', justifyContent: 'center' },
  codeCopy: { flex: 1, gap: 2 },
  codeEyebrow: { fontSize: 9, lineHeight: 12, letterSpacing: 1, fontWeight: '800', color: Colors.greenDark },
  codeValue: { ...Typography.h2, color: Colors.navy, letterSpacing: 1.2 },
  codeMeta: { fontSize: 10, lineHeight: 14, color: Colors.muted },
  sectionGroup: { gap: Spacing.md },
  sectionSubtitle: { ...Typography.small, color: Colors.muted, marginTop: -Spacing.sm },
  mapCard: { height: 290, overflow: 'hidden', borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceMuted, ...Shadow },
  locationList: { gap: Spacing.sm },
  locationCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 88, padding: 12, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  locationIndex: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  locationIndexText: { ...Typography.label, color: Colors.muted },
  locationCopy: { flex: 1, minWidth: 0, gap: 2 },
  locationName: { ...Typography.bodyStrong, color: Colors.ink },
  locationAddress: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  locationMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  locationMetaText: { fontSize: 10, lineHeight: 13, color: Colors.muted, fontWeight: '600' },
  metaDot: { color: Colors.muted },
  directionsButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: Colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  termsCard: { gap: Spacing.md },
  infoLine: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  infoIcon: { width: 31, height: 31, borderRadius: 11, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  infoCopy: { flex: 1, gap: 2 },
  infoTitle: { ...Typography.label, color: Colors.ink },
  infoText: { ...Typography.small, color: Colors.inkSoft },
  checkoutCard: { gap: Spacing.md },
  checkoutCopy: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  checkoutLabel: { ...Typography.small, color: Colors.muted },
  checkoutValue: { ...Typography.h3, color: Colors.navy },
  checkoutButton: { width: '100%' },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  modalCard: { width: '100%', maxWidth: 430, borderRadius: Radius.xl, backgroundColor: Colors.surface, padding: Spacing.xxl, gap: Spacing.lg, alignItems: 'center', ...Shadow },
  confirmIcon: { width: 68, height: 68, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  successIcon: { width: 68, height: 68, borderRadius: 24, backgroundColor: Colors.green, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { ...Typography.h2, color: Colors.ink, textAlign: 'center' },
  modalText: { ...Typography.body, color: Colors.muted, textAlign: 'center' },
  modalStrong: { fontWeight: '800', color: Colors.ink },
  selectedLocation: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: 12, borderRadius: Radius.md, backgroundColor: Colors.surfaceTint },
  selectedLocationTitle: { ...Typography.bodyStrong, color: Colors.ink },
  selectedLocationText: { fontSize: 11, lineHeight: 15, color: Colors.muted },
  modalActions: { width: '100%', flexDirection: 'row', gap: Spacing.sm },
  modalAction: { flex: 1 },
  modalCode: { width: '100%', padding: 17, borderRadius: Radius.lg, backgroundColor: Colors.limeSoft, alignItems: 'center', gap: 4 },
  modalCodeLabel: { fontSize: 9, lineHeight: 12, letterSpacing: 1.2, fontWeight: '800', color: Colors.greenDark },
  modalCodeValue: { fontSize: 26, lineHeight: 32, fontWeight: '900', color: Colors.navy, letterSpacing: 1.5 },
  errorText: { ...Typography.small, color: Colors.red, textAlign: 'center' },
  bodyText: { ...Typography.body, color: Colors.muted },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
