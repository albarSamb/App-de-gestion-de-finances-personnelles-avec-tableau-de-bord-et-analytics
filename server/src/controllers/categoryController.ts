import { Response } from 'express';
import pool from '../database';
import { AuthRequest } from '../types';

export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const result = await pool.query(
      'SELECT id, name, color, icon, created_at FROM categories WHERE user_id = $1 ORDER BY name',
      [userId]
    );

    res.json({
      categories: result.rows.map(row => ({
        id: row.id,
        name: row.name,
        color: row.color,
        icon: row.icon,
        createdAt: row.created_at
      }))
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des catégories:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const createCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { name, color, icon } = req.body;

    // Vérifier si la catégorie existe déjà
    const existingCategory = await pool.query(
      'SELECT id FROM categories WHERE user_id = $1 AND name = $2',
      [userId, name]
    );

    if (existingCategory.rows.length > 0) {
      res.status(400).json({ error: 'Cette catégorie existe déjà' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO categories (user_id, name, color, icon) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, name, color, icon, created_at`,
      [userId, name, color, icon]
    );

    const category = result.rows[0];

    res.status(201).json({
      message: 'Catégorie créée avec succès',
      category: {
        id: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
        createdAt: category.created_at
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la catégorie:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const deleteCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Catégorie non trouvée' });
      return;
    }

    res.json({ message: 'Catégorie supprimée avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression de la catégorie:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};