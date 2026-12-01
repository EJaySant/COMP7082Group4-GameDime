import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const storefrontRepository = require("../../repositories/storefrontRepository");
const utils = require("../../managers/utils");
const storefrontManager = require("../../managers/storefrontManager");

describe("storefrontManager", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("getAllStorefronts delegates to storefrontRepository.findAll", async () => {
        const mockStores = [{ id: "1", name: "Steam", cheapSharkStorefrontID: "1" }];
        vi.spyOn(storefrontRepository, "findAll").mockResolvedValue(mockStores);

        await expect(storefrontManager.getAllStorefronts()).resolves.toEqual(mockStores);
    });

    it("getStorefrontById delegates to storefrontRepository.findById", async () => {
        vi.spyOn(storefrontRepository, "findById").mockResolvedValue({ id: "42", name: "GOG" });

        await expect(storefrontManager.getStorefrontById("42")).resolves.toEqual({ id: "42", name: "GOG" });
    });

    it("scanStorefronts inserts new storefronts and adds Microsoft Store if missing", async () => {
        vi.spyOn(utils, "fetchCheapSharkRequest").mockResolvedValue({
            ok: true,
            json: async () => [{ storeID: "1", storeName: "Steam" }]
        });
        vi.spyOn(storefrontRepository, "findAll").mockResolvedValue([]);
        const insertSpy = vi.spyOn(storefrontRepository, "insert").mockResolvedValue({});

        await storefrontManager.scanStorefronts();

        expect(insertSpy).toHaveBeenCalledTimes(2);
        expect(insertSpy.mock.calls[0][0]).toMatchObject({ name: "Steam", cheapSharkStorefrontID: "1" });
        expect(insertSpy.mock.calls[1][0]).toMatchObject({ name: "Microsoft Store", cheapSharkStorefrontID: null });
    });
});