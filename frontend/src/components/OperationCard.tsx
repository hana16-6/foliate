import { getOperationColor, getOperationSymbol } from '@/utils/operation.utils';
import { Button, Card, Col, Popconfirm, Row, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { Clock, Plus, Trash2, User } from 'lucide-react';

const { Text } = Typography;

interface OperationCardProps {
  operation: TreeOperation;
  onAddChild: (id: string) => void;
  onDelete: (id: string) => void;
}

dayjs.extend(relativeTime);

const OperationCard = ({ operation, onAddChild, onDelete }: OperationCardProps) => {
  const symbol = getOperationSymbol(operation.operationType);
  const color = getOperationColor(operation.operationType);
  const userName = operation.user?.name ?? 'Unknown';

  return (
    <Card size="small" className="mb-2">
      <Row justify="space-between" align="middle" gutter={[16, 16]}>
        <Col>
          <div>
            {operation.title && (
              <Typography.Text type="secondary" className="text-xs block mb-1">
                {operation.title}
              </Typography.Text>
            )}
            <Space>
              <span className="text-base text-gray-500 font-mono">
                {operation.beforeValue.toFixed(2)}
              </span>
              <span className="text-lg font-semibold font-mono" style={{ color }}>
                {symbol} {operation.value}
              </span>
              <span className="text-sm text-gray-500">=</span>
              {/* Typography.Text follows colorText, so the result stays legible
                  in both themes. */}
              <Text strong className="text-lg font-mono">
                {operation.afterValue.toFixed(2)}
              </Text>
            </Space>
          </div>

          <Space align="center" className="text-gray-500">
            <Space align="center">
              <User className="h-4 w-4" />
              <span>{userName}</span>
            </Space>

            <Text type="secondary">•</Text>

            <Space align="center">
              <Clock className="h-4 w-4" />
              <span>{dayjs(operation.updatedAt).fromNow()}</span>
            </Space>
          </Space>
        </Col>

        <Col>
          <Space>
            <Popconfirm
              title="Delete this operation?"
              description={
                operation.children.length > 0
                  ? 'Every operation branching from it will be deleted too.'
                  : 'This cannot be undone.'
              }
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => onDelete(operation.id)}
            >
              <Button type="text" danger icon={<Trash2 className="w-4 h-4" />} />
            </Popconfirm>
            <Button
              type="dashed"
              size="large"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => onAddChild(operation.id)}
            >
              Add Operation
            </Button>
          </Space>
        </Col>
      </Row>
    </Card>
  );
};

export default OperationCard;
