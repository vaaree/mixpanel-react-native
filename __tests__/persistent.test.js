// Test UUID generation with uuid v9
describe("MixpanelPersistent - UUID Generation", () => {
  const token = "test-token";

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("should generate device ID using uuid.v4() with polyfill", async () => {
    // Set up mocks before requiring modules
    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockResolvedValue(null),
        setItem: jest.fn().mockResolvedValue(undefined),
        removeItem: jest.fn().mockResolvedValue(undefined),
      })),
    }));

    jest.doMock("uuid", () => ({
      v4: jest.fn(() => "polyfilled-uuid-1234"),
    }));

    // Now require the modules
    const { MixpanelPersistent } = require("mixpanel-react-native/javascript/mixpanel-persistent");
    const uuid = require("uuid");

    // Create instance
    MixpanelPersistent.instance = null;
    const mixpanelPersistent = MixpanelPersistent.getInstance(null, token);

    // Load device ID (which triggers UUID generation)
    await mixpanelPersistent.loadDeviceId(token);

    // Verify uuid.v4 was called
    expect(uuid.v4).toHaveBeenCalled();

    // Verify the device ID was set
    expect(mixpanelPersistent.getDeviceId(token)).toBe("polyfilled-uuid-1234");
  });

  it("should use uuid v9 named export correctly", async () => {
    // This test verifies that our uuid v9 import pattern works
    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockResolvedValue(null),
        setItem: jest.fn().mockResolvedValue(undefined),
        removeItem: jest.fn().mockResolvedValue(undefined),
      })),
    }));

    // uuid v9 exports v4 as a named export
    jest.doMock("uuid", () => ({
      v4: jest.fn(() => "uuid-v9-style-id"),
    }));

    const { MixpanelPersistent } = require("mixpanel-react-native/javascript/mixpanel-persistent");

    MixpanelPersistent.instance = null;
    const mixpanelPersistent = MixpanelPersistent.getInstance(null, token);

    await mixpanelPersistent.loadDeviceId(token);

    // Verify the device ID uses the uuid v9 mock
    expect(mixpanelPersistent.getDeviceId(token)).toBe("uuid-v9-style-id");
  });

  it("should load existing device ID from storage without regenerating", async () => {
    // This test ensures backward compatibility - existing users keep their device IDs
    const existingDeviceId = "550e8400-e29b-41d4-a716-446655440000";
    const deviceIdKey = `MIXPANEL_${token}_DEVICE_ID`;

    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockImplementation((key) => {
          // Only return the device ID for the device ID key
          if (key === deviceIdKey) {
            return Promise.resolve(existingDeviceId);
          }
          return Promise.resolve(null);
        }),
        setItem: jest.fn().mockResolvedValue(undefined),
        removeItem: jest.fn().mockResolvedValue(undefined),
      })),
    }));

    jest.doMock("uuid", () => ({
      v4: jest.fn(() => "should-not-be-used"),
    }));

    const { MixpanelPersistent } = require("mixpanel-react-native/javascript/mixpanel-persistent");
    const uuid = require("uuid");

    MixpanelPersistent.instance = null;
    const mixpanelPersistent = MixpanelPersistent.getInstance(null, token);

    await mixpanelPersistent.loadDeviceId(token);

    // UUID should NOT be generated when device ID already exists in storage
    expect(uuid.v4).not.toHaveBeenCalled();
    // Existing device ID should be loaded correctly
    expect(mixpanelPersistent.getDeviceId(token)).toBe(existingDeviceId);
  });
});

describe("MixpanelPersistent - Tectonic context and safe parsing", () => {
  const token = "test-token";
  const superPropertiesKey = `MIXPANEL_${token}_SUPER_PROPERTIES`;
  const tectonicContextKey = `MIXPANEL_${token}_TECTONIC_CONTEXT`;
  const deviceIdKey = `MIXPANEL_${token}_DEVICE_ID`;
  const distinctIdKey = `MIXPANEL_${token}_DISTINCT_ID`;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("should safely fall back when super properties and tectonic context JSON are corrupt", async () => {
    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockImplementation((key) => {
          if (key === superPropertiesKey || key === tectonicContextKey) {
            return Promise.resolve("not-json");
          }
          return Promise.resolve(null);
        }),
        setItem: jest.fn().mockResolvedValue(undefined),
        removeItem: jest.fn().mockResolvedValue(undefined),
      })),
    }));

    const {
      MixpanelPersistent,
    } = require("mixpanel-react-native/javascript/mixpanel-persistent");

    MixpanelPersistent.instance = null;
    const mixpanelPersistent = MixpanelPersistent.getInstance(null, token);

    await mixpanelPersistent.loadSuperProperties(token);
    await mixpanelPersistent.loadTectonicContext(token);

    expect(mixpanelPersistent.getSuperProperties(token)).toEqual({});
    expect(mixpanelPersistent.getTectonicContext(token)).toEqual({});
  });

  it("should persist tectonic context across repeated initialization", async () => {
    const storageData = new Map([
      [deviceIdKey, "device-123"],
      [distinctIdKey, "$device:device-123"],
    ]);

    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockImplementation((key) =>
          Promise.resolve(storageData.has(key) ? storageData.get(key) : null)
        ),
        setItem: jest.fn().mockImplementation((key, value) => {
          storageData.set(key, value);
          return Promise.resolve(undefined);
        }),
        removeItem: jest.fn().mockImplementation((key) => {
          storageData.delete(key);
          return Promise.resolve(undefined);
        }),
      })),
    }));

    const {
      MixpanelPersistent,
    } = require("mixpanel-react-native/javascript/mixpanel-persistent");

    MixpanelPersistent.instance = null;
    let mixpanelPersistent = MixpanelPersistent.getInstance(null, token);
    await mixpanelPersistent.loadTectonicContext(token);
    mixpanelPersistent.updateTectonicContext(token, {
      referrer: "deep-link",
      originalReferrer: "https://google.com",
      landingUrl: "vaaree://home",
      landingParams: {
        source: "push",
      },
      ttHeimdallUser: {
        utm: "partner",
      },
      ttHeimdallSession: {
        sid: "session-1",
      },
      ttHeimdallReferrer: {
        ref: "affiliate",
      },
      ttHermesClientDeviceId: "hermes-device",
      ttHermesClientSessionId: "hermes-session",
      ttHermesClientInstanceId: "hermes-instance",
      gaClientId: "ga-client",
      gaSessionId: "ga-session",
      gaSessionNumber: "2",
      fbp: "fbp-123",
      fbc: "fbc-123",
      ptc: "ptc-123",
      ttShopifyUserId: "shopify-user",
      ttShopifySessionId: "shopify-session",
      clevertapId: "clevertap-123",
      deltaXIds: {
        dxid: "delta-x",
      },
    });
    await mixpanelPersistent.persistTectonicContext(token);

    MixpanelPersistent.instance = null;
    mixpanelPersistent = MixpanelPersistent.getInstance(null, token);
    await mixpanelPersistent.initializationCompletePromise(token);

    expect(mixpanelPersistent.getTectonicContext(token)).toEqual({
      referrer: "deep-link",
      originalReferrer: "https://google.com",
      landingUrl: "vaaree://home",
      landingParams: {
        source: "push",
      },
      ttHeimdallUser: {
        utm: "partner",
      },
      ttHeimdallSession: {
        sid: "session-1",
      },
      ttHeimdallReferrer: {
        ref: "affiliate",
      },
      ttHermesClientDeviceId: "hermes-device",
      ttHermesClientSessionId: "hermes-session",
      ttHermesClientInstanceId: "hermes-instance",
      gaClientId: "ga-client",
      gaSessionId: "ga-session",
      gaSessionNumber: "2",
      fbp: "fbp-123",
      fbc: "fbc-123",
      ptc: "ptc-123",
      ttShopifyUserId: "shopify-user",
      ttShopifySessionId: "shopify-session",
      clevertapId: "clevertap-123",
      deltaXIds: {
        dxid: "delta-x",
      },
    });
  });

  it("should clear tectonic context on reset", async () => {
    const storageData = new Map([
      [deviceIdKey, "device-123"],
      [distinctIdKey, "$device:device-123"],
      [
        tectonicContextKey,
        JSON.stringify({
          referrer: "deep-link",
          originalReferrer: "https://google.com",
          landingUrl: "vaaree://home",
          landingParams: {
            source: "push",
          },
          ttHeimdallUser: {
            utm: "partner",
          },
          ttHeimdallSession: {
            sid: "session-1",
          },
          ttHeimdallReferrer: {
            ref: "affiliate",
          },
          ttHermesClientDeviceId: "hermes-device",
          ttHermesClientSessionId: "hermes-session",
          ttHermesClientInstanceId: "hermes-instance",
          gaClientId: "ga-client",
          gaSessionId: "ga-session",
          gaSessionNumber: "2",
          fbp: "fbp-123",
          fbc: "fbc-123",
          ptc: "ptc-123",
          ttShopifyUserId: "shopify-user",
          ttShopifySessionId: "shopify-session",
          clevertapId: "clevertap-123",
          deltaXIds: {
            dxid: "delta-x",
          },
        }),
      ],
    ]);

    jest.doMock("mixpanel-react-native/javascript/mixpanel-storage", () => ({
      AsyncStorageAdapter: jest.fn().mockImplementation(() => ({
        getItem: jest.fn().mockImplementation((key) =>
          Promise.resolve(storageData.has(key) ? storageData.get(key) : null)
        ),
        setItem: jest.fn().mockImplementation((key, value) => {
          storageData.set(key, value);
          return Promise.resolve(undefined);
        }),
        removeItem: jest.fn().mockImplementation((key) => {
          storageData.delete(key);
          return Promise.resolve(undefined);
        }),
      })),
    }));

    const {
      MixpanelPersistent,
    } = require("mixpanel-react-native/javascript/mixpanel-persistent");

    MixpanelPersistent.instance = null;
    const mixpanelPersistent = MixpanelPersistent.getInstance(null, token);
    await mixpanelPersistent.initializationCompletePromise(token);

    expect(mixpanelPersistent.getTectonicContext(token)).toEqual({
      referrer: "deep-link",
      originalReferrer: "https://google.com",
      landingUrl: "vaaree://home",
      landingParams: {
        source: "push",
      },
      ttHeimdallUser: {
        utm: "partner",
      },
      ttHeimdallSession: {
        sid: "session-1",
      },
      ttHeimdallReferrer: {
        ref: "affiliate",
      },
      ttHermesClientDeviceId: "hermes-device",
      ttHermesClientSessionId: "hermes-session",
      ttHermesClientInstanceId: "hermes-instance",
      gaClientId: "ga-client",
      gaSessionId: "ga-session",
      gaSessionNumber: "2",
      fbp: "fbp-123",
      fbc: "fbc-123",
      ptc: "ptc-123",
      ttShopifyUserId: "shopify-user",
      ttShopifySessionId: "shopify-session",
      clevertapId: "clevertap-123",
      deltaXIds: {
        dxid: "delta-x",
      },
    });

    await mixpanelPersistent.reset(token);

    expect(storageData.has(tectonicContextKey)).toBe(false);
    expect(mixpanelPersistent.getTectonicContext(token)).toEqual({});
  });
});
