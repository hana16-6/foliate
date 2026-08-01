import '@/assets/css/style.css';
import routes from '@/apps/routes';
import AntDesignProvider from '@/providers/AntDesignProvider';
import AuthProvider from '@/providers/AuthProvider';
import { RouterProvider } from 'react-router-dom';
import '@xyflow/react/dist/style.css';

function App() {
  return (
    <>
      <AntDesignProvider>
        <AuthProvider>
          <RouterProvider router={routes} />
        </AuthProvider>
      </AntDesignProvider>
    </>
  );
}

export default App;
