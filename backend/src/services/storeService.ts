import { Tienda, Usuario } from "../models";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../utils/errors";
import { ROLES, type JwtPayload } from "./authService";

async function resolveActiveUser(userPayload: JwtPayload): Promise<Usuario> {
  const usuario = await Usuario.findByPk(userPayload.id);
  if (!usuario || !usuario.activo) {
    throw new UnauthorizedError("Usuario no autenticado o inactivo.");
  }
  return usuario;
}

/**
 * Lista tiendas disponibles según el rol del usuario autenticado:
 * - ADMIN: todas las tiendas ordenadas por nombre.
 * - SELLER / WAREHOUSE: únicamente su tienda asignada.
 */
export async function listStores(userPayload: JwtPayload): Promise<Tienda[]> {
  const usuario = await resolveActiveUser(userPayload);

  if (userPayload.rol === ROLES.ADMIN) {
    return Tienda.findAll({
      order: [["nombre", "ASC"]],
    });
  }

  return Tienda.findAll({
    where: { tienda_id: usuario.tienda_id },
    order: [["nombre", "ASC"]],
  });
}

/**
 * Obtiene el detalle de una tienda por ID.
 * SELLER / WAREHOUSE solo pueden consultar su propia tienda asignada.
 */
export async function getStoreById(
  storeId: number,
  userPayload: JwtPayload,
): Promise<Tienda> {
  const usuario = await resolveActiveUser(userPayload);

  if (userPayload.rol !== ROLES.ADMIN && usuario.tienda_id !== storeId) {
    throw new ForbiddenError("No tienes permisos para acceder a esta tienda.");
  }

  const tienda = await Tienda.findByPk(storeId);
  if (!tienda) {
    throw new NotFoundError("Tienda no encontrada.");
  }

  return tienda;
}
