/**
 * Seeds a demo dataset.
 *
 *   npm run seed          add the demo data, leaving existing records alone
 *   npm run seed:fresh    wipe users/discussions/operations first
 *
 * Operations are created through the operation service rather than written
 * directly, so every beforeValue, afterValue and depth in the seed is produced
 * by the same code path the API uses.
 */

import { Discussion, Operation, User } from '../models/index.js';
import operationService from '../services/operation.service.js';
import logger from '../utils/logger.utils.js';
import { connectDatabase, disconnectDatabase } from './connect.js';

const SHOULD_WIPE = process.argv.includes('--fresh');

const DEMO_PASSWORD = 'password123';

const USERS = [
  { name: 'Alice Johnson', email: 'alice@example.com' },
  { name: 'Charlie Brown', email: 'charlie@example.com' },
  { name: 'Diana Prince', email: 'diana@example.com' },
];

/**
 * Each tree is a nested literal; `children` is applied against its parent's
 * result, exactly as the API would.
 */
const DISCUSSIONS = [
  {
    title: 'Budget Calculation 2026',
    startingValue: 1000,
    tree: [
      {
        operationType: 'add',
        value: 500,
        author: 0,
        children: [
          {
            operationType: 'multiply',
            value: 2,
            author: 1,
            children: [
              {
                operationType: 'subtract',
                value: 500,
                author: 2,
                children: [{ operationType: 'divide', value: 5, author: 0, children: [] }],
              },
            ],
          },
          { operationType: 'subtract', value: 250, author: 2, children: [] },
        ],
      },
      { operationType: 'divide', value: 4, author: 1, children: [] },
    ],
  },
  {
    title: 'Simple Math Example',
    startingValue: 10,
    tree: [
      {
        operationType: 'add',
        value: 5,
        author: 0,
        children: [
          { operationType: 'multiply', value: 2, author: 1, children: [] },
          { operationType: 'subtract', value: 4, author: 2, children: [] },
        ],
      },
      { operationType: 'divide', value: 2, author: 2, children: [] },
    ],
  },
  {
    title: 'Compound Interest Sandbox',
    startingValue: 2500,
    tree: [
      {
        operationType: 'multiply',
        value: 1.05,
        author: 2,
        children: [{ operationType: 'multiply', value: 1.05, author: 2, children: [] }],
      },
    ],
  },
];

async function wipe() {
  logger.info('Wiping users, discussions and operations…');

  await Promise.all([
    Operation.deleteMany({}),
    Discussion.deleteMany({}),
    User.deleteMany({}),
  ]);
}

async function seedUsers() {
  const users = [];

  for (const definition of USERS) {
    // `create` (not insertMany) so the pre-save hook hashes each password.
    const existing = await User.findOne({ email: definition.email });

    users.push(existing ?? (await User.create({ ...definition, password: DEMO_PASSWORD })));
  }

  logger.info(`Users ready: ${users.length}`);

  return users;
}

/**
 * Walks a nested tree definition depth-first, creating each node against the
 * id of the one above it.
 */
async function seedBranch({ nodes, discussionId, parentId, users }) {
  let created = 0;

  for (const node of nodes) {
    const operation = await operationService.createOperation({
      discussionId,
      parentId,
      operationType: node.operationType,
      value: node.value,
      userId: users[node.author].id,
    });

    created += 1;
    created += await seedBranch({
      nodes: node.children,
      discussionId,
      parentId: operation.id,
      users,
    });
  }

  return created;
}

async function seedDiscussions(users) {
  let totalOperations = 0;

  for (const [index, definition] of DISCUSSIONS.entries()) {
    const discussion = await Discussion.create({
      title: definition.title,
      startingValue: definition.startingValue,
      createdBy: users[index % users.length].id,
    });

    const created = await seedBranch({
      nodes: definition.tree,
      discussionId: discussion.id,
      parentId: null,
      users,
    });

    totalOperations += created;
    logger.info(`  "${discussion.title}" → ${created} operations`);
  }

  return totalOperations;
}

async function run() {
  await connectDatabase();

  if (SHOULD_WIPE) {
    await wipe();
  }

  const users = await seedUsers();
  const operations = await seedDiscussions(users);

  logger.info('---');
  logger.info(`Seed complete: ${DISCUSSIONS.length} discussions, ${operations} operations`);
  logger.info(`Sign in with any of: ${USERS.map((user) => user.email).join(', ')}`);
  logger.info(`Password: ${DEMO_PASSWORD}`);

  await disconnectDatabase();
}

run().catch(async (error) => {
  logger.error('Seed failed', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
