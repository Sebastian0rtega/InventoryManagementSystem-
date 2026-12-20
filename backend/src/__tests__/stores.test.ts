import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../app";
import { env } from "../config/env";
import { Tienda, Usuario } from "../models";

function tokenFor(rol: "ADMIN" | "SELLER" | "WAREHOUSE", id: number): string {
  return jwt.sign({ id, rol }, env.jwt.secret, { expiresIn: "1h" });
}

const stores = [
  {
    tienda_id: 1,
    nombre: "Casa Matriz",
    direccion: "Av. Principal 123",
    created_at: new Date("2026-01-01T00:00:00.000Z"),
    updated_at: new Date("2026-01-01T00:00:00.000Z"),
  },
  {
    tienda_id: 2,
    nombre: "Sucursal Norte",
    direccion: "Calle Norte 456",
    created_at: new Date("2026-01-01T00:00:00.000Z"),
    updated_at: new Date("2026-01-01T00:00:00.000Z"),
  },
];

describe("endpoints de tiendas (/api/stores)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("rechaza solicitudes sin token con 401", async () => {
    const response = await request(app).get("/api/stores");
    expect(response.status).toBe(401);
  });

  test("ADMIN recibe todas las tiendas ordenadas por nombre", async () => {
    jest.spyOn(Usuario, "findByPk").mockResolvedValue({
      usuario_id: 1,
      tienda_id: 1,
      activo: true,
    } as Usuario);
    const findAllSpy = jest
      .spyOn(Tienda, "findAll")
      .mockResolvedValue(stores as unknown as Tienda[]);

    const response = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", 1)}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0].nombre).toBe("Casa Matriz");
    expect(findAllSpy).toHaveBeenCalledWith({ order: [["nombre", "ASC"]] });
  });

  test.each(["SELLER", "WAREHOUSE"] as const)(
    "%s solo recibe su tienda asignada",
    async (role) => {
      jest.spyOn(Usuario, "findByPk").mockResolvedValue({
        usuario_id: 2,
        tienda_id: 2,
        activo: true,
      } as Usuario);
      const findAllSpy = jest
        .spyOn(Tienda, "findAll")
        .mockResolvedValue([stores[1]] as unknown as Tienda[]);

      const response = await request(app)
        .get("/api/stores")
        .set("Authorization", `Bearer ${tokenFor(role, 2)}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].tienda_id).toBe(2);
      expect(findAllSpy).toHaveBeenCalledWith({
        where: { tienda_id: 2 },
        order: [["nombre", "ASC"]],
      });
    },
  );

  test("SELLER no puede consultar otra tienda por ID (403)", async () => {
    jest.spyOn(Usuario, "findByPk").mockResolvedValue({
      usuario_id: 2,
      tienda_id: 2,
      activo: true,
    } as Usuario);

    const response = await request(app)
      .get("/api/stores/1")
      .set("Authorization", `Bearer ${tokenFor("SELLER", 2)}`);

    expect(response.status).toBe(403);
  });

  test("ADMIN recibe 404 cuando la tienda no existe y 400 con ID inválido", async () => {
    jest.spyOn(Usuario, "findByPk").mockResolvedValue({
      usuario_id: 1,
      tienda_id: 1,
      activo: true,
    } as Usuario);
    jest.spyOn(Tienda, "findByPk").mockResolvedValue(null);

    const notFound = await request(app)
      .get("/api/stores/999")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", 1)}`);
    expect(notFound.status).toBe(404);

    const invalid = await request(app)
      .get("/api/stores/abc")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", 1)}`);
    expect(invalid.status).toBe(400);
  });

  test("rechaza usuario inactivo con 401", async () => {
    jest.spyOn(Usuario, "findByPk").mockResolvedValue({
      usuario_id: 5,
      tienda_id: 1,
      activo: false,
    } as Usuario);

    const response = await request(app)
      .get("/api/stores")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", 5)}`);

    expect(response.status).toBe(401);
  });
});
