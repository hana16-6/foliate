import { ApiError } from '@/api/client';
import { App } from 'antd';

/**
 * Turns a thrown value into a user-facing message.
 *
 * Field-level detail from express-validator is preferred over the generic
 * "Validation failed" so the user learns which field is wrong.
 */
function useApiMessage() {
  const { message } = App.useApp();

  const displayError = (error: unknown, fallback = 'Something went wrong') => {
    if (error instanceof ApiError) {
      message.error(error.detail || fallback);
      return;
    }

    message.error(error instanceof Error ? error.message : fallback);
  };

  const displaySuccess = (text: string) => message.success(text);

  return { displayError, displaySuccess };
}

export default useApiMessage;
