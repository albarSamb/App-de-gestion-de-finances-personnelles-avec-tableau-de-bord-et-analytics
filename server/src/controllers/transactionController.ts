import { Response } from 'express';
import pool from '../database';
import { AuthRequest } from '../types';

export const getTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { page = '1', limit = '10', category, type, startDate, endDate } = req.query;

    let query = `
      SELECT t.id, t.amount, t.description, t.transaction_date, t.type, t.created_at,
             c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = $1
    `;
    
    const queryParams: any[] = [userId];
    let paramCount = 1;

    // Filtres
    if (category) {
      paramCount++;
      query += ` AND t.category_id = $${paramCount}`;
      queryParams.push(category);
    }

    if (type) {
      paramCount++;
      query += ` AND t.type = $${paramCount}`;
      queryParams.push(type);
    }

    if (startDate) {
      paramCount++;
      query += ` AND t.transaction_date >= $${paramCount}`;
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      query += ` AND t.transaction_date <= $${paramCount}`;
      queryParams.push(endDate);
    }

    query += ` ORDER BY t.transaction_date DESC, t.created_at DESC`;

    // Pagination
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
    paramCount++;
    query += ` LIMIT $${paramCount}`;
    queryParams.push(parseInt(limit as string));

    paramCount++;
    query += ` OFFSET $${paramCount}`;
    queryParams.push(offset);

    const result = await pool.query(query, queryParams);

    // Compter le total pour la pagination
    let countQuery = 'SELECT COUNT(*) FROM transactions WHERE user_id = $1';
    const countParams = [userId];
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      transactions: result.rows.map(row => ({
        id: row.id,
        amount: parseFloat(row.amount),
        description: row.description,
        transactionDate: row.transaction_date,
        type: row.type,
        category: row.category_name ? {
          name: row.category_name,
          color: row.category_color,
          icon: row.category_icon
        } : null,
        createdAt: row.created_at
      })),
      pagination: {
        currentPage: parseInt(page as string),
        totalPages: Math.ceil(total / parseInt(limit as string)),
        totalItems: total,
        itemsPerPage: parseInt(limit as string)
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des transactions:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const createTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { amount, description, categoryId, transactionDate, type } = req.body;

    const result = await pool.query(
      `INSERT INTO transactions (user_id, amount, description, category_id, transaction_date, type) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, amount, description, transaction_date, type, created_at`,
      [userId, amount, description, categoryId || null, transactionDate, type]
    );

    const transaction = result.rows[0];

    // Récupérer les infos de la catégorie si elle existe
    let category = null;
    if (categoryId) {
      const categoryResult = await pool.query(
        'SELECT name, color, icon FROM categories WHERE id = $1',
        [categoryId]
      );
      if (categoryResult.rows.length > 0) {
        category = categoryResult.rows[0];
      }
    }

    res.status(201).json({
      message: 'Transaction créée avec succès',
      transaction: {
        id: transaction.id,
        amount: parseFloat(transaction.amount),
        description: transaction.description,
        transactionDate: transaction.transaction_date,
        type: transaction.type,
        category,
        createdAt: transaction.created_at
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la transaction:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const { amount, description, categoryId, transactionDate, type } = req.body;

    const result = await pool.query(
      `UPDATE transactions 
       SET amount = $1, description = $2, category_id = $3, transaction_date = $4, type = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND user_id = $7
       RETURNING id, amount, description, transaction_date, type, updated_at`,
      [amount, description, categoryId || null, transactionDate, type, id, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Transaction non trouvée' });
      return;
    }

    const transaction = result.rows[0];

    res.json({
      message: 'Transaction mise à jour avec succès',
      transaction: {
        id: transaction.id,
        amount: parseFloat(transaction.amount),
        description: transaction.description,
        transactionDate: transaction.transaction_date,
        type: transaction.type,
        updatedAt: transaction.updated_at
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la transaction:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Transaction non trouvée' });
      return;
    }

    res.json({ message: 'Transaction supprimée avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression de la transaction:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};

export const getStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { period = 'month' } = req.query;

    let dateFilter = '';
    if (period === 'week') {
      dateFilter = "AND transaction_date >= CURRENT_DATE - INTERVAL '7 days'";
    } else if (period === 'month') {
      dateFilter = "AND transaction_date >= CURRENT_DATE - INTERVAL '30 days'";
    } else if (period === 'year') {
      dateFilter = "AND transaction_date >= CURRENT_DATE - INTERVAL '1 year'";
    }

    // Statistiques générales
    const statsResult = await pool.query(
      `SELECT 
         SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses,
         COUNT(*) as total_transactions
       FROM transactions 
       WHERE user_id = $1 ${dateFilter}`,
      [userId]
    );

    // Dépenses par catégorie
    const categoryStatsResult = await pool.query(
      `SELECT c.name, c.color, SUM(t.amount) as total
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.user_id = $1 AND t.type = 'expense' ${dateFilter}
       GROUP BY c.id, c.name, c.color
       ORDER BY total DESC`,
      [userId]
    );

    const stats = statsResult.rows[0];
    const totalIncome = parseFloat(stats.total_income || '0');
    const totalExpenses = parseFloat(stats.total_expenses || '0');
    const balance = totalIncome - totalExpenses;

    res.json({
      period,
      summary: {
        totalIncome,
        totalExpenses,
        balance,
        totalTransactions: parseInt(stats.total_transactions)
      },
      expensesByCategory: categoryStatsResult.rows.map(row => ({
        category: row.name || 'Sans catégorie',
        color: row.color || '#6B7280',
        amount: parseFloat(row.total)
      }))
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};