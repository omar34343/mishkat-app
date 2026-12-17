/** Prayer times, adhan alerts and qibla: built in part 3. */
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';

export default function Prayer() {
  const { t } = useI18n();
  return (
    <Screen>
      <Card>
        <T variant="mut">{t('coming_soon')}</T>
      </Card>
    </Screen>
  );
}
