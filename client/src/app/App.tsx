import { Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { Page } from '@/components/Page';
import { routes } from '@/app/routes';
import { UiKit } from '@/pages/UiKit';

export function App() {
  return (
    <Routes>
      <Route path={routes.login} element={<Page title="Вхід і реєстрація" />} />
      <Route element={<Layout />}>
        <Route path={routes.home} element={<Page title="Для мене" />} />
        <Route path={routes.games} element={<Page title="Каталог ігор" />} />
        <Route path={routes.sessions} element={<Page title="Сесії" />} />
        <Route path={routes.sessionNew} element={<Page title="Створення сесії" />} />
        <Route path={routes.session} element={<Page title="Сесія" />} />
        <Route path={routes.player} element={<Page title="Профіль гравця" />} />
        <Route path={routes.analytics} element={<Page title="Аналітика" />} />
        <Route path={routes.import} element={<Page title="Імпорт даних" />} />
        <Route path={routes.profile} element={<Page title="Профіль" />} />
        <Route path={routes.uiKit} element={<UiKit />} />
      </Route>
    </Routes>
  );
}
