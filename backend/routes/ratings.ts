import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../services/supabaseAdmin';

const router = Router();

// POST /api/ratings - Submit rating and review
router.post('/', async (req: Request, res: Response) => {
  try {
    const { bookingId, contractorId, rating, review } = req.body;

    if (!bookingId || !contractorId || !rating) {
      return res.status(400).json({ 
        error: 'Missing required fields: bookingId, contractorId, rating' 
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Insert rating
    const { data: ratingRecord, error: ratingError } = await supabaseAdmin
      .from('ratings')
      .insert({
        booking_id: bookingId,
        contractor_id: contractorId,
        rating,
        review: review || null,
      })
      .select()
      .single();

    if (ratingError) throw ratingError;

    // Update contractor average rating
    const { data: contractor, error: contractorError } = await supabaseAdmin
      .from('contractor_profiles')
      .select('rating, total_jobs')
      .eq('user_id', contractorId)
      .single();

    if (!contractorError && contractor) {
      const newAverageRating = 
        (contractor.rating * contractor.total_jobs + rating) / (contractor.total_jobs + 1);

      await supabaseAdmin
        .from('contractor_profiles')
        .update({
          rating: newAverageRating,
          total_jobs: contractor.total_jobs + 1,
        })
        .eq('user_id', contractorId);
    }

    // Update booking status to completed
    await supabaseAdmin
      .from('bookings')
      .update({ status: 'completed' })
      .eq('id', bookingId);

    res.json({
      success: true,
      data: ratingRecord,
    });
  } catch (error: any) {
    console.error('Rating submission error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
