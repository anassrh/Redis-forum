import {
  createCategory,
  deleteCategoryById,
  followCategory,
  listCategoriesForUser,
  listThreadsByCategory,
  unfollowCategory,
} from "../services/categoryService.js";

export async function create(req, res) {
  try {
    const category = await createCategory({
      ...req.body,
      createdBy: req.auth.user.id,
    });
    return res.status(201).json(category);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function list(req, res) {
  try {
    const categories = await listCategoriesForUser(req.auth.user.id);
    return res.status(200).json(categories);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function follow(req, res) {
  try {
    const result = await followCategory({
      userId: req.auth.user.id,
      categoryId: req.params.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function unfollow(req, res) {
  try {
    const result = await unfollowCategory({
      userId: req.auth.user.id,
      categoryId: req.params.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function threadsByCategory(req, res) {
  try {
    const threads = await listThreadsByCategory(req.params.id);
    return res.status(200).json(threads);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function remove(req, res) {
  try {
    const result = await deleteCategoryById(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}
