import { Button, Form, Input, InputNumber, Modal, Space, theme, Typography } from 'antd';
import { Divide, Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface OperationModalProps {
  open: boolean;
  currentValue: number;
  onClose: () => void;
  onSubmit: (type: OperationType, value: number, title?: string) => void;
  isSubmitting?: boolean;
  mode?: 'create' | 'edit';
  initialValues?: {
    type: OperationType;
    value: number;
    title?: string;
  };
}

const OPERATION_LABELS: Record<OperationType, string> = {
  add: 'Add',
  subtract: 'Subtract',
  multiply: 'Multiply',
  divide: 'Divide',
};

const OPERATION_SYMBOLS: Record<OperationType, string> = {
  add: '+',
  subtract: '-',
  multiply: '×',
  divide: '÷',
};

export default function OperationModal({
  open,
  currentValue,
  onClose,
  onSubmit,
  isSubmitting = false,
  mode = 'create',
  initialValues,
}: Readonly<OperationModalProps>) {
  const [form] = Form.useForm<OperationFormFields>();
  const { token } = theme.useToken();
  const [selectedOperation, setSelectedOperation] = useState<OperationType>('add');
  const [titleTouched, setTitleTouched] = useState(false);

  const value = Form.useWatch('value', form);

  useEffect(() => {
    if (open) {
      form.resetFields();
      if (initialValues) {
        form.setFieldsValue({ value: initialValues.value, title: initialValues.title });
        setSelectedOperation(initialValues.type);
        setTitleTouched(!!initialValues.title?.trim());
      } else {
        setSelectedOperation('add');
        setTitleTouched(false);
      }
    }
  }, [open, form, initialValues]);

  useEffect(() => {
    if (titleTouched) {
      return;
    }
    const numericValue = typeof value === 'number' ? value : '';
    const autoTitle = `${OPERATION_LABELS[selectedOperation].toUpperCase()} ${numericValue}`.trim();
    form.setFieldsValue({ title: autoTitle });
  }, [form, selectedOperation, titleTouched, value]);

  const previewResult = useMemo(() => {
    if (typeof value !== 'number') {
      return null;
    }
    if (selectedOperation === 'divide' && value === 0) {
      return null;
    }
    switch (selectedOperation) {
      case 'add':
        return currentValue + value;
      case 'subtract':
        return currentValue - value;
      case 'multiply':
        return currentValue * value;
      case 'divide':
        return currentValue / value;
      default:
        return null;
    }
  }, [currentValue, selectedOperation, value]);

  const handleFinish = (values: OperationFormFields) => {
    onSubmit(selectedOperation, values.value, values.title);
  };

  return (
    <Modal
      className="operation-modal"
      centered
      title={
        <>
          <Typography.Title level={3} className="!mb-1">
            {mode === 'edit' ? 'Edit Operation' : 'Add Operation'}
          </Typography.Title>
          <Typography.Text type="secondary">
            Choose an operation and enter a value to calculate the result.
          </Typography.Text>
        </>
      }
      open={open}
      onCancel={onClose}
      onOk={form.submit}
      okText={mode === 'edit' ? 'Update Operation' : 'Add Operation'}
      maskClosable={false}
      okButtonProps={{ size: 'large', loading: isSubmitting }}
      cancelButtonProps={{ size: 'large', disabled: isSubmitting }}
    >
      <div className="mb-6">
        <Typography.Text strong>Operation</Typography.Text>
        <Space size="small" className="mt-3" wrap>
          <Button
            type={selectedOperation === 'add' ? 'primary' : 'default'}
            icon={<Plus size={16} />}
            onClick={() => setSelectedOperation('add')}
          >
            {OPERATION_LABELS.add}
          </Button>
          <Button
            type={selectedOperation === 'subtract' ? 'primary' : 'default'}
            icon={<Minus size={16} />}
            onClick={() => setSelectedOperation('subtract')}
          >
            {OPERATION_LABELS.subtract}
          </Button>
          <Button
            type={selectedOperation === 'multiply' ? 'primary' : 'default'}
            icon={<X size={16} />}
            onClick={() => setSelectedOperation('multiply')}
          >
            {OPERATION_LABELS.multiply}
          </Button>
          <Button
            type={selectedOperation === 'divide' ? 'primary' : 'default'}
            icon={<Divide size={16} />}
            onClick={() => setSelectedOperation('divide')}
          >
            {OPERATION_LABELS.divide}
          </Button>
        </Space>
      </div>

      <Form form={form} layout="vertical" onFinish={handleFinish} size="large">
        <Form.Item<OperationFormFields>
          label="Value"
          name="value"
          rules={[{ required: true, message: 'Please enter a value' }]}
        >
          <InputNumber placeholder="Enter a number" className="!w-full" />
        </Form.Item>
        <Form.Item<OperationFormFields> label="Title (Optional)" name="title">
          <Input
            placeholder="Enter title"
            onChange={(event) => setTitleTouched(event.target.value.trim().length > 0)}
          />
        </Form.Item>
      </Form>

      {/* Themed fill rather than a fixed slate, so the panel does not stay
          white in dark mode. */}
      <div className="rounded-lg p-4 mt-4" style={{ backgroundColor: token.colorFillTertiary }}>
        <Typography.Text type="secondary" className="block mb-2">
          PREVIEW
        </Typography.Text>
        <Space size="small" className="text-lg">
          <Typography.Text strong>{currentValue}</Typography.Text>
          <Typography.Text strong className="text-aurora">
            {OPERATION_SYMBOLS[selectedOperation]}
          </Typography.Text>
          <Typography.Text strong>{typeof value === 'number' ? value : '?'}</Typography.Text>
          <Typography.Text strong>→</Typography.Text>
          <Typography.Text strong>{previewResult === null ? '?' : previewResult}</Typography.Text>
        </Space>
      </div>
    </Modal>
  );
}
