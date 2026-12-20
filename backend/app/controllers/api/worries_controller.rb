module Api
  class WorriesController < ApplicationController
    before_action :set_worry, only: [ :show, :update, :destroy, :suggest_sub_worries, :similar_worries ]

    def index
      worries = current_user.worries.ordered_for_period.includes(:parent, :sub_worries)
      worries = worries.where(status: params[:status]) if params[:status].present?
      render json: { worries: WorrySerializer.collection(worries) }
    end

    def show
      render json: { worry: WorrySerializer.call(@worry, include_sub_worries: true) }
    end

    def create
      worry = current_user.worries.new(worry_params)
      if worry.save
        render json: { worry: WorrySerializer.call(worry) }, status: :created
      else
        render json: { errors: worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def update
      if @worry.update(worry_update_params)
        @worry.reload
        render json: { worry: WorrySerializer.call(@worry) }
      else
        render json: { errors: @worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      if @worry.destroy
        head :no_content
      else
        render json: { errors: @worry.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def suggest_sub_worries
      with_gemini_errors do
        suggestions = WorryBreakdownService.suggest_for(@worry)
        render json: { suggestions: suggestions }
      end
    end

    def similar_worries
      with_gemini_errors do
        result = PastPerspectivesService.find_for(@worry)
        render json: result
      end
    end

    private

    def with_gemini_errors
      yield
    rescue GeminiClient::MissingApiKeyError => e
      render json: { errors: [ e.message ] }, status: :service_unavailable
    rescue GeminiClient::GenerationError => e
      render json: { errors: [ e.message ] }, status: :bad_gateway
    end

    def set_worry
      @worry = current_user.worries.includes(:parent, sub_worries: [ :parent, :sub_worries ]).find(params[:id])
    rescue ActiveRecord::RecordNotFound
      render json: { errors: [ "Worry not found" ] }, status: :not_found
    end

    def worry_params
      params.require(:worry).permit(:content, :category, :parent_id, :scheduled_for, :notes, :action_type, :initial_intensity, :review_intensity)
    end

    def worry_update_params
      params.require(:worry).permit(:content, :status, :resolution_type, :category, :parent_id, :scheduled_for, :notes, :action_type, :initial_intensity, :review_intensity)
    end
  end
end
