/**
 * More: Hajj/Umrah guide, prayer guide, donation, settings, privacy.
 * Donations open the official licensed platform OUTSIDE the app: the app never
 * handles money (Saudi fundraising law + App Store 3.2.2 / Google Play payments policy).
 */
import { Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { Row, Screen } from '@/components/ui';
import { useI18n } from '@/i18n';

const DONATION_URL = 'https://ehsan.sa'; // official national platform for licensed charities

export default function More() {
  const { t } = useI18n();

  const openDonation = async () => {
    try {
      await Linking.openURL(DONATION_URL);
    } catch {
      Alert.alert(t('more_donate'), DONATION_URL);
    }
  };

  return (
    <Screen>
      <Row icon="kaaba" label={t('guide_hajj')} detail={t('guide_hajj_sub')} onPress={() => router.push({ pathname: '/guide/[kind]', params: { kind: 'hajj' } })} />
      <Row icon="prayer" label={t('guide_salah')} detail={t('guide_salah_sub')} onPress={() => router.push({ pathname: '/guide/[kind]', params: { kind: 'salah' } })} />
      <Row icon="donate" label={t('more_donate')} detail="ehsan.sa" onPress={openDonation} />
      <Row icon="language" label={t('more_settings')} onPress={() => router.push('/settings')} />
      <Row icon="privacy" label={t('more_privacy')} onPress={() => router.push('/privacy')} />
    </Screen>
  );
}
