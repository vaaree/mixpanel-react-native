type MixpanelType = any;
type MixpanelProperties = {[key: string]: MixpanelType};

export type TectonicContext = {
  referrer?: MixpanelType | null;
  originalReferrer?: MixpanelType | null;
  landingUrl?: MixpanelType | null;
  landingParams?: MixpanelType | null;
  ttHeimdallUser?: MixpanelType | null;
  ttHeimdallSession?: MixpanelType | null;
  heimdallReferrer?: MixpanelType | null;
  ttHeimdallReferrer?: MixpanelType | null;
  ttHermesClientDeviceId?: MixpanelType | null;
  ttHermesClientSessionId?: MixpanelType | null;
  ttHermesClientInstanceId?: MixpanelType | null;
  gaClientId?: MixpanelType | null;
  gaSessionId?: MixpanelType | null;
  gaSessionNumber?: MixpanelType | null;
  fbp?: MixpanelType | null;
  fbc?: MixpanelType | null;
  ptc?: MixpanelType | null;
  ttShopifyUserId?: MixpanelType | null;
  ttShopifySessionId?: MixpanelType | null;
  clevertapId?: MixpanelType | null;
  deltaXIds?: MixpanelType | null;
};

export type ScreenContext = {
  routePath?: string | null;
  routeParams?: Record<string, MixpanelType> | null;
  deepLinkUrl?: string | null;
  deepLinkParams?: Record<string, MixpanelType> | null;
  currentUrl?: string | null;
  currentUrlParams?: Record<string, MixpanelType> | null;
};

export type MixpanelAsyncStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export class Mixpanel {
  constructor(token: string, trackAutoMaticEvents: boolean);
  constructor(token: string, trackAutoMaticEvents: boolean, useNative: true);
  constructor(
    token: string,
    trackAutomaticEvents: boolean,
    useNative: false,
    storage?: MixpanelAsyncStorage
  );
  static init(
    token: string,
    trackAutomaticEvents: boolean,
    optOutTrackingDefault?: boolean
  ): Promise<Mixpanel>;
  init(
    optOutTrackingDefault?: boolean,
    superProperties?: MixpanelProperties,
    serverURL?: string,
    useGzipCompression?: boolean
  ): Promise<void>;
  setServerURL(serverURL: string): void;
  setLoggingEnabled(loggingEnabled: boolean): void;
  setFlushOnBackground(flushOnBackground: boolean): void;
  setUseIpAddressForGeolocation(useIpAddressForGeolocation: boolean): void;
  setFlushBatchSize(flushBatchSize: number): void;
  hasOptedOutTracking(): Promise<boolean>;
  optInTracking(): void;
  optOutTracking(): void;
  identify(distinctId: string): Promise<void>;
  alias(alias: string, distinctId: string): void;
  track(eventName: string, properties?: MixpanelProperties): void;
  trackScreenView(
    screenName: string,
    properties?: MixpanelProperties,
    screenContext?: ScreenContext
  ): Promise<void>;
  getPeople(): People;
  trackWithGroups(
    eventName: string,
    properties?: MixpanelProperties,
    groups?: MixpanelProperties
  ): void;
  setGroup(groupKey: string, groupID: MixpanelType): void;
  getGroup(groupKey: string, groupID: MixpanelType): MixpanelGroup;
  addGroup(groupKey: string, groupID: MixpanelType): void;
  removeGroup(groupKey: string, groupID: MixpanelType): void;
  deleteGroup(groupKey: string, groupID: MixpanelType): void;
  registerSuperProperties(properties: MixpanelProperties): void;
  registerSuperPropertiesOnce(properties: MixpanelProperties): void;
  unregisterSuperProperty(propertyName: string): void;
  getSuperProperties(): Promise<MixpanelProperties>;
  getProperties(): Promise<MixpanelProperties>;
  setTectonicContext(context: TectonicContext): Promise<void>;
  clearTectonicContext(): Promise<void>;
  clearSuperProperties(): void;
  timeEvent(eventName: string): void;
  eventElapsedTime(eventName: string): Promise<number>;
  reset(): void;
  getDistinctId(): Promise<string>;
  getDeviceId(): Promise<string>;
  flush(): void;
}

export class People {
  constructor(token: string, mixpanelInstance: any);
  set(prop: string, to: MixpanelType): void;
  set(properties: MixpanelProperties): void;
  setOnce(prop: string, to: MixpanelType): void;
  setOnce(properties: MixpanelProperties): void;
  increment(prop: string, by: number): void;
  increment(properties: MixpanelProperties): void;
  append(name: string, value: MixpanelType): void;
  union(name: string, value: Array<MixpanelType>): void;
  remove(name: string, value: MixpanelType): void;
  unset(name: string): void;
  trackCharge(charge: number, properties: MixpanelProperties): void;
  clearCharges(): void;
  deleteUser(): void;
}

export class MixpanelGroup {
  constructor(
    token: string,
    groupKey: string,
    groupID: MixpanelType,
    mixpanelInstance: any
  );
  set(prop: string, to: MixpanelType): void;
  setOnce(prop: string, to: MixpanelType): void;
  unset(prop: string): void;
  remove(name: string, value: MixpanelType): void;
  union(name: string, value: MixpanelType): void;
}
