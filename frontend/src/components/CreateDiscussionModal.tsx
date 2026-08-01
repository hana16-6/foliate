import discussionApi from '@/api/discussion.api';
import useApiMessage from '@/hooks/useApiMessage';
import { Form, Input, InputNumber, Modal, Typography } from 'antd';
import { useState } from 'react';

interface CreateDiscussionModalProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onCreateDiscussion: (discussion: Discussion) => void;
}

function CreateDiscussionModal(props: Readonly<CreateDiscussionModalProps>) {
  const { isOpen, setIsOpen, onCreateDiscussion } = props;
  const [form] = Form.useForm<DiscussionFormFields>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { displayError, displaySuccess } = useApiMessage();

  const onFinish = async (values: DiscussionFormFields) => {
    setIsSubmitting(true);

    try {
      // The form field is named `initialValue`; the API field is
      // `startingValue`.
      const discussion = await discussionApi.create({
        title: values.title,
        startingValue: values.initialValue,
      });

      onCreateDiscussion(discussion);
      displaySuccess('Discussion created');
      form.resetFields();
      setIsOpen(false);
    } catch (error) {
      displayError(error, 'Unable to create the discussion');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setIsOpen(false);
  };

  return (
    <Modal
      title={
        <>
          <Typography.Title level={3} className="!mb-1">
            Create New Discussion
          </Typography.Title>
          <Typography.Text type="secondary">
            Start a new discussion tree with an initial value.
          </Typography.Text>
        </>
      }
      open={isOpen}
      onOk={form.submit}
      onCancel={handleCancel}
      okText="Create Discussion"
      maskClosable={false}
      okButtonProps={{
        size: 'large',
        loading: isSubmitting,
      }}
      cancelButtonProps={{
        size: 'large',
        disabled: isSubmitting,
      }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        className="!mt-3"
        size="large"
      >
        <Form.Item<DiscussionFormFields>
          label="Discussion Title"
          name="title"
          rules={[
            { required: true },
            { min: 3, message: 'Title must be at least 3 characters' },
            { max: 100, message: 'Title must be at most 100 characters' },
          ]}
        >
          <Input autoFocus placeholder="Enter a descriptive title..." />
        </Form.Item>

        <Form.Item<DiscussionFormFields>
          label="Initial Value"
          name="initialValue"
          rules={[{ required: true }]}
        >
          <InputNumber placeholder="Enter starting number..." className="!w-full" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default CreateDiscussionModal;
