import * as migration_20261205_064349_initial from './20261205_064349_initial';
import * as migration_20261205_065749_drafts from './20261205_065749_drafts';
import * as migration_20261205_073700_roles_audit from './20261205_073700_roles_audit';
import * as migration_20261205_075139_live_rooms from './20261205_075139_live_rooms';

export const migrations = [
  {
    up: migration_20261205_064349_initial.up,
    down: migration_20261205_064349_initial.down,
    name: '20261205_064349_initial',
  },
  {
    up: migration_20261205_065749_drafts.up,
    down: migration_20261205_065749_drafts.down,
    name: '20261205_065749_drafts',
  },
  {
    up: migration_20261205_073700_roles_audit.up,
    down: migration_20261205_073700_roles_audit.down,
    name: '20261205_073700_roles_audit',
  },
  {
    up: migration_20261205_075139_live_rooms.up,
    down: migration_20261205_075139_live_rooms.down,
    name: '20261205_075139_live_rooms'
  },
];
