import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const gameRepository = require("../../repositories/gameRepository");
const gameManager = require("../../managers/gameManager");

describe("gameManager", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it("getFilteredGames passes query, sortCriteria, pageNum, and limitNum to repository", async () => {
        const mockResult = { games: [{ id: "1", title: "Alpha Quest" }], total: 1 };
        const findFilteredSpy = vi.spyOn(gameRepository, "findFiltered").mockResolvedValue(mockResult);

        const res = await gameManager.getFilteredGames({
            query: { genre: "Adventure", maxPrice: 10 },
            sortCriteria: "lowest price",
            pageNum: 1,
            limitNum: 20
        });

        expect(findFilteredSpy).toHaveBeenCalledWith({
            query: { genre: "Adventure", maxPrice: 10 },
            sortCriteria: "lowest price",
            pageNum: 1,
            limitNum: 20
        });
        expect(res).toEqual(mockResult);
    });

    it("getDistinctGenres and getDistinctPlatforms return repository values", async () => {
        vi.spyOn(gameRepository, "getDistinctGenres").mockResolvedValue(["Action", "Adventure"]);
        vi.spyOn(gameRepository, "getDistinctPlatforms").mockResolvedValue(["PC", "PlayStation 5"]);

        await expect(gameManager.getDistinctGenres()).resolves.toEqual(["Action", "Adventure"]);
        await expect(gameManager.getDistinctPlatforms()).resolves.toEqual(["PC", "PlayStation 5"]);
    });
});