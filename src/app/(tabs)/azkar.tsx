/** Adhkar (Hisn al-Muslim) with counter: built in part 4. */
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';

export default function Azkar() {
  const { t } = useI18n();
  return (
    <Screen>
      <Card>
        <T variant="mut">{t('coming_soon')}</T>
      </Card>
    </Screen>
  );
}
