/** In-app privacy summary. The full policy page is prepared in phase 5. */
import { Card, Screen, T } from '@/components/ui';
import { useI18n } from '@/i18n';

export default function Privacy() {
  const { t } = useI18n();
  return (
    <Screen>
      <Card>
        <T>{t('privacy_text')}</T>
      </Card>
    </Screen>
  );
}
