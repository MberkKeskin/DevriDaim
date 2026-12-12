import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ActionButton, AppHeader, AppScreen, Card, Pill, type IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import type { WalletTransaction } from '@/types';

const conversionOptions = [100, 250, 500];

const money = (value: number) =>
  `₺${value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function WalletScreen() {
  const { stats, wallet, convertPointsToCash } = useApp();
  const [selectedPoints, setSelectedPoints] = useState(100);
  const [feedback, setFeedback] = useState<string | null>(null);

  const convertSelected = () => {
    const result = convertPointsToCash(selectedPoints);
    setFeedback(
      result.ok
        ? `${money(result.amountTry)} nakit bakiyene eklendi.`
        : result.message,
    );
  };

  return (
    <AppScreen>
      <AppHeader
        title="Nakit cüzdan"
        subtitle="Görev kazançların ve puan dönüşümlerin tek yerde"
        right={
          <Pill
            label={`${stats.points.toLocaleString('tr-TR')} puan`}
            icon="sparkles"
            color={Colors.navy}
            backgroundColor={Colors.limeSoft}
          />
        }
      />

      <LinearGradient
        colors={['#12392C', '#1B6046', '#2A8B62']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.balanceCard}
      >
        <View style={styles.balanceTop}>
          <View style={styles.walletIcon}>
            <Ionicons name="wallet" size={28} color={Colors.lime} />
          </View>
          <Pill label="AKTİF" icon="checkmark-circle" color={Colors.navy} backgroundColor={Colors.lime} />
        </View>
        <Text style={styles.balanceLabel}>KULLANILABİLİR BAKİYE</Text>
        <Text style={styles.balanceValue}>{money(wallet.balanceTry)}</Text>
        <View style={styles.balanceFooter}>
          <View>
            <Text style={styles.footerValue}>{money(wallet.lifetimeEarnedTry)}</Text>
            <Text style={styles.footerLabel}>toplam kazanım</Text>
          </View>
          <View style={styles.footerDivider} />
          <View>
            <Text style={styles.footerValue}>{wallet.transactions.length}</Text>
            <Text style={styles.footerLabel}>cüzdan hareketi</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Puanı nakde çevir</Text>
            <Text style={styles.sectionSubtitle}>100 puan = ₺1,00 cüzdan bakiyesi</Text>
          </View>
          <Ionicons name="swap-horizontal" size={22} color={Colors.greenDark} />
        </View>
        <View style={styles.conversionRow}>
          {conversionOptions.map((points) => {
            const disabled = stats.points < points;
            return (
              <Pressable
                key={points}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`${points} puanı ${money(points / 100)} nakit bakiyeye çevir`}
                onPress={() => {
                  setSelectedPoints(points);
                  setFeedback(null);
                }}
                style={({ pressed }) => [
                  styles.conversionButton,
                  selectedPoints === points && !disabled && styles.conversionSelected,
                  disabled && styles.conversionDisabled,
                  pressed && !disabled && styles.pressed,
                ]}
              >
                <Text style={styles.conversionPoints}>{points}</Text>
                <Text style={styles.conversionLabel}>PUAN</Text>
                <View style={styles.conversionArrow}>
                  <Ionicons name="arrow-forward" size={13} color={Colors.greenDark} />
                </View>
                <Text style={styles.conversionMoney}>{money(points / 100)}</Text>
              </Pressable>
            );
          })}
        </View>
        <ActionButton
          label={`${selectedPoints.toLocaleString('tr-TR')} puanı ${money(selectedPoints / 100)} bakiyeye çevir`}
          icon="swap-horizontal"
          disabled={stats.points < selectedPoints}
          onPress={convertSelected}
        />
        {!!feedback && (
          <View style={styles.feedback}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.greenDark} />
            <Text style={styles.feedbackText}>{feedback}</Text>
          </View>
        )}
      </View>

      <Card style={styles.earnCard}>
        <View style={styles.earnIcon}>
          <Ionicons name="gift" size={24} color={Colors.amber} />
        </View>
        <View style={styles.earnCopy}>
          <Text style={styles.earnTitle}>Görevlerden nakit kazan</Text>
          <Text style={styles.earnText}>Günlük ve haftalık görev ödülünü aldığında nakit tutar doğrudan cüzdanına eklenir.</Text>
        </View>
        <Ionicons name="chevron-forward" size={19} color={Colors.muted} />
      </Card>
      <ActionButton
        label="Kazandıran görevleri gör"
        icon="flame-outline"
        onPress={() => router.push('/(tabs)/missions')}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Son hareketler</Text>
        {wallet.transactions.length ? (
          wallet.transactions.map((transaction) => (
            <TransactionRow key={transaction.id} transaction={transaction} />
          ))
        ) : (
          <Card style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={28} color={Colors.muted} />
            <Text style={styles.emptyTitle}>Henüz cüzdan hareketi yok</Text>
            <Text style={styles.emptyText}>İlk görev ödülünü alarak veya puan dönüştürerek cüzdanını kullanmaya başlayabilirsin.</Text>
          </Card>
        )}
      </View>

      <View style={styles.notice}>
        <Ionicons name="shield-checkmark-outline" size={19} color={Colors.greenDark} />
        <Text style={styles.noticeText}>
          Bu bakiye Devridaim partnerlerinde kullanılacak uygulama içi nakit değeridir. Banka hesabına çekim, ödeme kuruluşu entegrasyonu tamamlandığında açılacaktır.
        </Text>
      </View>
    </AppScreen>
  );
}

function TransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const icon: IconName = transaction.kind === 'mission_reward' ? 'gift-outline' : 'swap-horizontal';
  const color = transaction.kind === 'mission_reward' ? Colors.amber : Colors.green;
  const date = new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(transaction.occurredAt));

  return (
    <Card style={styles.transactionCard}>
      <View style={[styles.transactionIcon, { backgroundColor: `${color}1F` }]}>
        <Ionicons name={icon} size={21} color={color} />
      </View>
      <View style={styles.transactionCopy}>
        <Text style={styles.transactionTitle}>{transaction.title}</Text>
        <Text style={styles.transactionDetail}>{transaction.detail} • {date}</Text>
      </View>
      <Text style={styles.transactionAmount}>+{money(transaction.amountTry)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  balanceCard: { borderRadius: Radius.xl, padding: Spacing.xxl, gap: Spacing.sm, overflow: 'hidden', ...Shadow },
  balanceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  walletIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  balanceLabel: { fontSize: 10, lineHeight: 14, fontWeight: '900', letterSpacing: 1.1, color: Colors.lime },
  balanceValue: { fontSize: 42, lineHeight: 49, fontWeight: '900', letterSpacing: -1.2, color: Colors.white },
  balanceFooter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xl, marginTop: Spacing.lg, paddingTop: Spacing.lg, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.13)' },
  footerValue: { ...Typography.h3, color: Colors.white },
  footerLabel: { fontSize: 10, lineHeight: 14, color: '#C9DAD1' },
  footerDivider: { width: 1, height: 34, backgroundColor: 'rgba(255,255,255,0.13)' },
  section: { gap: Spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { ...Typography.h2, color: Colors.ink },
  sectionSubtitle: { ...Typography.small, color: Colors.muted },
  conversionRow: { flexDirection: 'row', gap: Spacing.sm },
  conversionButton: { flex: 1, minWidth: 0, minHeight: 105, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.borderStrong, backgroundColor: Colors.surface, padding: Spacing.md, alignItems: 'center', justifyContent: 'center', ...Shadow },
  conversionSelected: { borderColor: Colors.green, borderWidth: 2, backgroundColor: Colors.greenSoft },
  conversionDisabled: { opacity: 0.42 },
  conversionPoints: { ...Typography.h3, color: Colors.ink },
  conversionLabel: { fontSize: 8, lineHeight: 11, fontWeight: '900', color: Colors.muted },
  conversionArrow: { marginVertical: 4 },
  conversionMoney: { ...Typography.label, color: Colors.greenDark },
  feedback: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.greenSoft },
  feedbackText: { flex: 1, ...Typography.small, color: Colors.greenDark, fontWeight: '700' },
  earnCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.amberSoft, borderColor: Colors.amber },
  earnIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  earnCopy: { flex: 1, gap: 3 },
  earnTitle: { ...Typography.bodyStrong, color: Colors.ink },
  earnText: { ...Typography.small, color: Colors.inkSoft },
  transactionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  transactionIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  transactionCopy: { flex: 1, gap: 2 },
  transactionTitle: { ...Typography.bodyStrong, color: Colors.ink },
  transactionDetail: { fontSize: 10, lineHeight: 14, color: Colors.muted },
  transactionAmount: { ...Typography.bodyStrong, color: Colors.greenDark },
  emptyCard: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl },
  emptyTitle: { ...Typography.bodyStrong, color: Colors.ink },
  emptyText: { ...Typography.small, color: Colors.muted, textAlign: 'center', maxWidth: 310 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.greenSoft, padding: Spacing.md },
  noticeText: { flex: 1, fontSize: 11, lineHeight: 16, color: Colors.greenDark },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
});
